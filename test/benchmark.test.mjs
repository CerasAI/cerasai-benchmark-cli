import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const cliPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "cerasai-bench.mjs");
import {
  formatMarkdownSummary,
  runStreamingTrial,
  summarizeTrials,
} from "../src/benchmark.mjs";

async function startMockSseServer() {
  const server = http.createServer(async (req, res) => {
    if (req.headers.authorization !== "Bearer sk-ceras-bench-test") {
      res.writeHead(401, { "Content-Type": "application/json", "x-request-id": "bench-401" });
      res.end(JSON.stringify({ error: { message: "Unauthorized" } }));
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "x-request-id": "bench-req-1",
    });
    res.write('data: {"choices":[{"delta":{"reasoning_content":"step 1"}}]}\n\n');
    await new Promise(resolve => setTimeout(resolve, 15));
    res.write('data: {"choices":[{"delta":{"content":"function retry() {}"}}],"usage":{"prompt_tokens":20,"completion_tokens":40}}\n\n');
    res.write("data: [DONE]\n\n");
    res.end();
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}/v1` };
}

test("runStreamingTrial measures TTFT, throughput, usage, and x-request-id", async () => {
  const { server, baseUrl } = await startMockSseServer();
  try {
    const trial = await runStreamingTrial({
      model: "moonshotai/Kimi-K3.1-Pro",
      prompt: "Test prompt",
      apiKey: "sk-ceras-bench-test",
      baseUrl,
    });
    assert.equal(trial.model, "moonshotai/Kimi-K3.1-Pro");
    assert.equal(trial.requestId, "bench-req-1");
    assert.equal(trial.promptTokens, 20);
    assert.equal(trial.completionTokens, 40);
    assert.ok(trial.ttftMs >= 0);
    assert.ok(trial.totalMs >= trial.ttftMs);
    assert.ok(trial.tokensPerSec > 0);

    const summary = summarizeTrials([trial, trial]);
    assert.equal(summary.runs, 2);
    const md = formatMarkdownSummary(summary);
    assert.ok(md.includes("moonshotai/Kimi-K3.1-Pro"));
    assert.ok(md.includes("Avg Throughput (tok/s)"));
  } finally {
    server.close();
  }
});

test("rejects missing API key, empty trial list, and HTTP 401", async () => {
  const { server, baseUrl } = await startMockSseServer();
  try {
    await assert.rejects(
      () => runStreamingTrial({ model: "zai-org/GLM-5.3-Flash", prompt: "Hi", apiKey: "", baseUrl }),
      /CERASAI_API_KEY is required/,
    );
    await assert.rejects(
      () => runStreamingTrial({ model: "zai-org/GLM-5.3-Flash", prompt: "Hi", apiKey: "sk-ceras-wrong", baseUrl }),
      /HTTP 401/,
    );
    assert.throws(() => summarizeTrials([]), /At least one benchmark trial/);
  } finally {
    server.close();
  }
});

test("CLI rejects invalid flags and non-positive run counts cleanly", () => {
  const badRuns = spawnSync(process.execPath, [cliPath, "--runs", "abc"], { encoding: "utf8" });
  assert.equal(badRuns.status, 1);
  assert.match(badRuns.stderr, /--runs requires a positive integer/);

  const missingRuns = spawnSync(process.execPath, [cliPath, "--runs"], { encoding: "utf8" });
  assert.equal(missingRuns.status, 1);
  assert.match(missingRuns.stderr, /--runs requires a positive integer/);

  const unknown = spawnSync(process.execPath, [cliPath, "--unknown"], { encoding: "utf8" });
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /Unknown argument/);

  const help = spawnSync(process.execPath, [cliPath, "--help"], { encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage: cerasai-bench/);
});
