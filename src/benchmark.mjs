import { performance } from "node:perf_hooks";

export const DEFAULT_BASE_URL = "https://api.cerasai.cloud/v1";

export async function runStreamingTrial({
  model,
  prompt,
  maxTokens = 256,
  apiKey = process.env.CERASAI_API_KEY,
  baseUrl = process.env.CERASAI_BASE_URL || DEFAULT_BASE_URL,
  reasoningEffort,
  fetchImpl = globalThis.fetch,
}) {
  if (!apiKey) {
    throw new Error("CERASAI_API_KEY is required.");
  }
  const url = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const payload = {
    model,
    messages: [{ role: "user", content: prompt }],
    max_tokens: maxTokens,
    stream: true,
    stream_options: { include_usage: true },
    ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
  };

  const startedAt = performance.now();
  const res = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify(payload),
  });

  const requestId = res.headers.get("x-request-id");
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} (x-request-id: ${requestId || "n/a"}): ${errText}`);
  }

  let ttftMs = null;
  let outputChars = 0;
  let usage = null;
  const decoder = new TextDecoder();
  if (!res.body) {
    throw new Error(`Empty response body (x-request-id: ${requestId || "n/a"})`);
  }
  const reader = res.body.getReader();
  let buffer = "";

  const processLine = line => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const raw = trimmed.slice(5).trim();
    if (!raw || raw === "[DONE]") return;
    const evt = JSON.parse(raw);
    const delta = evt.choices?.[0]?.delta;
    const piece = (delta?.content || "") + (delta?.reasoning_content || "");
    if (piece.length > 0) {
      if (ttftMs === null) ttftMs = performance.now() - startedAt;
      outputChars += piece.length;
    }
    if (evt.usage) usage = evt.usage;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) processLine(line);
    }
    processLine(buffer + decoder.decode());
  } finally {
    reader.releaseLock();
  }

  const totalMs = Math.max(0.001, performance.now() - startedAt);
  const completionTokens = usage?.completion_tokens ?? Math.max(1, Math.ceil(outputChars / 4));
  const promptTokens = usage?.prompt_tokens ?? null;
  const generationSec = Math.max(0.001, (totalMs - (ttftMs ?? 0)) / 1000);
  const tokensPerSec = completionTokens / generationSec;

  return {
    model,
    requestId,
    ttftMs: Number((ttftMs ?? totalMs).toFixed(2)),
    totalMs: Number(totalMs.toFixed(2)),
    promptTokens,
    completionTokens,
    tokensPerSec: Number(tokensPerSec.toFixed(2)),
  };
}

export function summarizeTrials(trials) {
  if (!Array.isArray(trials) || trials.length === 0) {
    throw new Error("At least one benchmark trial is required.");
  }
  const avg = key => Number((trials.reduce((acc, t) => acc + t[key], 0) / trials.length).toFixed(2));
  return {
    model: trials[0].model,
    runs: trials.length,
    avgTtftMs: avg("ttftMs"),
    avgTotalMs: avg("totalMs"),
    avgTokensPerSec: avg("tokensPerSec"),
    trials,
  };
}

export function formatMarkdownSummary(summary) {
  const rows = [
    "| Model | Runs | Avg TTFT (ms) | Avg Total (ms) | Avg Throughput (tok/s) |",
    "| - | - | - | - | - |",
    `| \`${summary.model}\` | ${summary.runs} | ${summary.avgTtftMs} | ${summary.avgTotalMs} | ${summary.avgTokensPerSec} |`,
  ];
  return rows.join("\n");
}
