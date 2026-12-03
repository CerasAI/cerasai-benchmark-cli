#!/usr/bin/env node
import {
  formatMarkdownSummary,
  runStreamingTrial,
  summarizeTrials,
} from "../src/benchmark.mjs";

const USAGE = "Usage: cerasai-bench --model <id> [--runs <n>] [--max-tokens <n>] [--reasoning-effort <level>] [--prompt <text>] [--json]";

function parsePositiveIntFlag(flag, raw) {
  if (raw === undefined || !/^\d+$/.test(raw)) {
    throw new RangeError(`${flag} requires a positive integer, received '${raw ?? ""}'.`);
  }
  const value = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${flag} must be at least 1.`);
  }
  return value;
}

function parseRequiredStringFlag(flag, raw) {
  if (!raw || raw.startsWith("--")) {
    throw new RangeError(`${flag} requires a value.`);
  }
  return raw;
}

function parseArgs(argv) {
  const args = {
    model: "deepseek-ai/DeepSeek-V4.1-Flash-1017",
    prompt: "Write a concise TypeScript helper that retries an async function with exponential backoff.",
    runs: 3,
    maxTokens: 256,
    reasoningEffort: undefined,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--model") args.model = parseRequiredStringFlag(flag, argv[++i]);
    else if (flag === "--prompt") args.prompt = parseRequiredStringFlag(flag, argv[++i]);
    else if (flag === "--runs") args.runs = parsePositiveIntFlag(flag, argv[++i]);
    else if (flag === "--max-tokens") args.maxTokens = parsePositiveIntFlag(flag, argv[++i]);
    else if (flag === "--reasoning-effort") args.reasoningEffort = parseRequiredStringFlag(flag, argv[++i]);
    else if (flag === "--json") args.json = true;
    else if (flag === "--help" || flag === "-h") {
      console.log(USAGE);
      process.exit(0);
    } else {
      throw new RangeError(`Unknown argument: ${flag}\n${USAGE}`);
    }
  }
  return args;
}

try {
  const args = parseArgs(process.argv.slice(2));
  const trials = [];
  for (let i = 0; i < args.runs; i++) {
    trials.push(
      await runStreamingTrial({
        model: args.model,
        prompt: args.prompt,
        maxTokens: args.maxTokens,
        reasoningEffort: args.reasoningEffort,
      }),
    );
  }
  const summary = summarizeTrials(trials);
  if (args.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(formatMarkdownSummary(summary));
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
