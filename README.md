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

### Active Models
<!-- CERASAI_MODELS_START -->
| Model ID | Maker | Input / 1M | Cached Input / 1M | Output / 1M |
| --- | --- | ---: | ---: | ---: |
| `zai-org/GLM-5.3-Flash` | Z.ai | $0.15 | $0.03 | $0.50 |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017` | DeepSeek | $0.30 | $0.006 | $1.20 |
| `zai-org/GLM-5.3` | Z.ai | $1.40 | $0.26 | $4.40 |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017-Fast` | DeepSeek | $0.33 | $0.0066 | $1.32 |
| `zai-org/GLM-5.3-Fast` | Z.ai | $1.54 | $0.286 | $4.84 |
| `zai-org/GLM-5.3-Flash-Fast` | Z.ai | $0.165 | $0.033 | $0.55 |
| `moonshotai/Kimi-K3.1-Pro` | Moonshot ai | $6.00 | $0.30 | $30.00 |
| `Cerasai/Qwen4-35B-A3B-Uncensored-Q8-GGUF` | Mistral ai | $0.00 | $0.00 | $0.00 |

_Auto-synced from [`GET https://api.cerasai.cloud/v1/models`](https://api.cerasai.cloud/v1/models)._
<!-- CERASAI_MODELS_END -->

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
