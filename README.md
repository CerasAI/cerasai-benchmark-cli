# CerasAI Benchmark CLI

Lightweight, zero-dependency Node.js CLI for measuring streaming Time-To-First-Token (TTFT) and output throughput (tokens/sec) across models on the [CerasAI Inference API](https://docs.cerasai.com) (`https://api.cerasai.cloud/v1`).

---

## English

### Features
- Measures real SSE TTFT, total latency, and generation throughput (`tok/s`)
- Requests final `usage` via `stream_options.include_usage`
- Captures `x-request-id` for every trial so runs match [Console Logs](https://console.cerasai.cloud/logs)
- Outputs clean Markdown tables or JSON (`--json`)

### Usage
```bash
export CERASAI_API_KEY="sk-ceras-your-api-key"
node bin/cerasai-bench.mjs --model moonshotai/Kimi-K3.1-Pro --runs 3 --max-tokens 256
```

### Run Tests
```bash
npm test
```

---

## Bahasa Indonesia

CLI Node.js ringan tanpa dependensi eksternal untuk mengukur *Time-To-First-Token* (TTFT) dan throughput keluaran (`tok/s`) streaming SSE pada [API Inferensi CerasAI](https://docs.cerasai.com/id) (`https://api.cerasai.cloud/v1`).

### Penggunaan & Pengujian
```bash
export CERASAI_API_KEY="sk-ceras-api-key-anda"
npm test
node bin/cerasai-bench.mjs --model deepseek-ai/DeepSeek-V4.1-Flash-1017 --runs 3
```

## License
MIT — see [LICENSE](./LICENSE).
