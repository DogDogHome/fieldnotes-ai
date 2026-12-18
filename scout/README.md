# Scout · 检索、追问与证据复核

[Live research desk](https://23.95.192.150/scout/) · [中文说明](README.zh-CN.md) · [Replays and metrics](../public/scout/scout-replay/) · [Implementation](research.py)

Scout is a bounded bilingual research agent. The first query comes from a planner. A second model call reads the five leading excerpts and asks what evidence is missing. The second search must differ from the first. A writer sees only the shortlisted documents. A separate reviewer call sees each proposed finding and its cited excerpts, not the entire collection.

This is a portfolio experiment. The number of rounds is fixed, but the second query depends on the observations. The reviewer uses the same model and can share its biases. Human review still matters.

## 90-second walkthrough

1. Open the desk. The initial report is a **recorded real run** with shortened excerpts. Click a numbered reference to find its source and ranks.
2. Open **Benchmark** to compare lexical, dense and fused retrieval. Inspect a miss. Switch to **Trace** to see the revised query.
3. Ask a public research question. Watch planning, search, reflection, ranking, drafting and review arrive over a streaming HTTP response.
4. Ask a follow-up on the same page. The previous database is queried again, without appending unrelated material to a global index.
5. Download the report or hand its findings to Relay. The browser previews the input before a second submission. Edit the action list and approve a local export. There is no outbound mail capability.

## Architecture

```mermaid
flowchart LR
  B[Browser] --> N[Nginx TLS and rate gate]
  N --> F[FastAPI]
  F --> Q[(SQLite quota and TTL)]
  F --> P[DeepSeek planner]
  P --> S[Web search + OpenAlex]
  S --> E[E5 ONNX on CPU]
  E --> V[(sqlite-vec per run)]
  V --> H[BM25 + dense RRF]
  H -->|round 1| G[Gap analysis]
  G -->|new query| S
  H -->|round 2| W[Writer]
  W --> C[Check source IDs]
  C --> R[Review cited excerpts]
  R --> B
```

| Component | Decision and trade-off |
| --- | --- |
| [Search](research.py) | [DeepSeek search](https://api-docs.deepseek.com/guides/search/) and [OpenAlex](https://developers.openalex.org/) in parallel. Failures are per provider. No user-provided URL is fetched directly by the server. Results can be snippets rather than complete documents. |
| [Encoding](retrieval.py) | Quantized [multilingual E5 small](https://huggingface.co/intfloat/multilingual-e5-small), CPU only. Masked mean pooling, L2 normalization, query/passage prefixes, 384 floats. Inputs truncate at 192 tokens. |
| [Retrieval](retrieval.py) | sqlite-vec KNN over normalized embeddings, top 40. BM25 uses English word tokens and Chinese bigrams. Reciprocal rank fusion uses 1/(20 + rank), then one result per URL and at most two per hostname. Different domains can reproduce the same paper. |
| [Review](research.py) | Up to five claims with one to three references each. Reject malformed or unknown IDs before semantic review. Suppress claims that do not pass review. A valid ID proves provenance only. |
| [Serving](server.py) | One Uvicorn process, two active slots, per-IP and global daily quotas with SQLite immediate transactions. NDJSON events and heartbeats keep the UI responsive. Reserved attempts are charged even if a provider fails. |
| [Relay](../public/relay.mjs) | An explicit draft and approve boundary. Changes to the task invalidate the draft. Export is local, not an external side effect. The [MCP stdio example](../agents/mcp.mjs) is a separate, optional offline integration. |

## Reproduce on Linux

Tested on Ubuntu with Python 3.14, SQLite loadable extensions and a single CPU. Use a dedicated virtual environment. Start in the repository root.

```sh
cd scout
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python download.py
DEEPSEEK_API_KEY=offline-tests python -m unittest -v
python benchmark.py
```

The download script verifies SHA-256 for the [pinned tokenizer and weights](https://huggingface.co/Xenova/multilingual-e5-small). The offline tests do not need a real provider credential. To serve locally, inject DEEPSEEK_API_KEY from a secret manager, then run the following in the same shell. The static mount is for local development only.

```sh
uvicorn dev:app --host 127.0.0.1 --port 8723 --workers 1
```

Open http://127.0.0.1:8723/scout/. The optional commands below make **billable requests** using the injected environment variable. Never paste your key into source files or frontend settings.

```sh
python example.py zh
RUN_LIVE_EVAL=yes python live_eval.py
```

## Evaluation records

On the [32-query retrieval fixture](../public/scout/scout-replay/benchmark.json), each of 16 English passages has one English and one Chinese question. Each query has one intended passage. Missing ranks score zero. The benchmark bypasses live query rewriting and domain caps. Cross-language queries disadvantage lexical matching. No claim about general web retrieval follows from this sample.

| Ranking | Hit@1 | Hit@3 | MRR |
| --- | ---: | ---: | ---: |
| BM25 | 10/32 | 14/32 | 0.375 |
| E5 | 25/32 | 27/32 | 0.840 |
| E5 + BM25 | 24/32 | 27/32 | 0.820 |

The fusion strategy lost one top-one hit versus E5. Inspect the individual ranks before changing fusion weights. If tuning, collect a separate held-out set and include multilingual documents.

[Six live smoke cases](../public/scout/scout-replay/live-eval.json) produced six cited reports, 23 retained findings out of 30 proposals and a median pipeline time of 13.6 seconds. These runs used 23,918 reported chat tokens plus twelve web searches. The COCO question retained only one of five proposals. Latency excludes one-time model loading. These counts do not measure factual accuracy, research completeness or independent human judgments.

## API and operations

- GET /api/health returns readiness metadata. POST /api/research accepts JSON with question (5–240 characters), language (zh or en) and an optional parent handle. Send X-Scout: 1 and a random X-Scout-Session value per browser tab. The response streams newline-delimited JSON events. An error after streaming begins is an error event. Cached results include the original trace.
- POST /api/plan accepts task (3–1000 characters) and language. Returns a pending plan. No direct tool execution.
- The demo defaults to 4 non-cached attempts per IP and 30 total per UTC day across both endpoints. A research run permits at most 4 model calls, 2 web queries and 2 OpenAlex requests. Relay uses one model call. CLI evaluation does not use the web quota. These are request limits, not a monetary cap.
- [systemd](scout.service) runs as a dedicated user with loopback binding. Supply a root-owned mode 0600 environment file outside the repo. Install the [Nginx snippet](api.nginx) inside a TLS virtual host. Define `limit_req_zone $binary_remote_addr zone=scout_requests:1m rate=10r/m;` in the http context. Proxy headers must be overwritten. Never expose the Uvicorn port directly.
- Cached responses and per-run vector databases live on disk for roughly six hours. Cleanup runs every ten minutes. Handles are signed for the originating IP and browser session. Quota rows store keyed client digests. This is not user authentication. Users behind a shared NAT share quota. Service logs omit question bodies. Provider retention is separate.
- Never submit secrets. Questions and selected extracts reach DeepSeek. Search phrases also reach OpenAlex. Prompt injection remains possible, so this system gives the model no shell, write access or arbitrary network tools. The optional local demo must not be used as a public server.
