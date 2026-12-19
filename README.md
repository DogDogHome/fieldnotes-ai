# Fieldnotes AI · Mr Yak

[**Portfolio**](https://mryakbuilds.github.io/fieldnotes-ai/) · [**Prompt Lab**](https://mryakbuilds.github.io/fieldnotes-ai/rsi/) · [**Industrial inspection**](https://mryakbuilds.github.io/fieldnotes-ai/inspection/) · [2026 H2 research notes](docs/research-2026-h2.md)

## When should an agent ask for help?

[Try the routing lab](https://mryakbuilds.github.io/fieldnotes-ai/returns/meta.html) · [Data and reproduction](https://github.com/MrYakBuilds/return-ops/blob/main/study/META.md)

A small model called every product an exact match, even after seeing more evidence. A second run used a fresh sample and Qwen3-4B in separate roles. Adjust the cost of a mistake, lookup, specialist review or delay and trace the choices on real Amazon ESCI labels.

## What should an agent forget?

[Explore selective forgetting](https://mryakbuilds.github.io/fieldnotes-ai/returns/conflict.html) · [Sources and experiments](https://github.com/MrYakBuilds/return-ops/blob/main/study/CONFLICT.md)

Two cached releases say 15:00. The requested edition says 14:00. The lab compares ten historical IANA releases in 18 zones and replays 264 version-specific queries. The historical rules are real. Query scenarios were constructed for the experiment.

## How do old forecasts survive a rule change?

[Explore versioned memory](https://mryakbuilds.github.io/fieldnotes-ai/returns/memory.html) · [Data, results and papers](https://github.com/MrYakBuilds/return-ops/blob/main/study/MEMORY.md)

I replayed six monthly NYC TLC files. A monitor sees forecast errors, a candidate learns from two days and a third day decides whether to keep it. Switch between event date and knowledge date to see which version was available.

## When should the coordinator check the source?

[Evidence replay](https://mryakbuilds.github.io/fieldnotes-ai/returns/inquiry.html) · [Protocol, model feedback and results](https://github.com/MrYakBuilds/return-ops/blob/main/study/INQUIRY.md)

I compared a vote-only workflow, a clause-count heuristic, unconditional verification, Qwen3-14B's choice and a validation-selected policy. On 48 synthetic test cases with injected policy misses, the selected approach read 26 sets of terms, fixed 2 routes and spoiled 0 correct routes. It scored 32/48 versus 36/48 for the original prompt. On a new 96-ticket follow-up, the learned policy with a calculator scored 96/96. The priority-based calculation control scored 96/96. These are synthetic cases.

## Which agent lost the evidence?

[Compare 4B, 14B and fixed priority](https://mryakbuilds.github.io/fieldnotes-ai/returns/lead.html) · [Run the study](https://github.com/MrYakBuilds/return-ops/blob/main/study/LEAD.md)

A coordinator received the same three votes on two tickets with different destinations. Explore 16 frozen cases, six model-authored edits and 24 variations in message order or format. The replay uses synthetic data and runs locally in the browser.

## Can a model learn from a blocked return?

[Model collaboration replay](https://mryakbuilds.github.io/fieldnotes-ai/returns/team.html) · [Study code and results](https://github.com/MrYakBuilds/return-ops/tree/main/study)

Qwen3-4B ran on a Colab T4 in separate specialist and coordinator roles. Two intercepted cases changed their vote after feedback. One explanation still confused elapsed days with age. The revised coordinator routed only 5 of 16 fresh cases correctly. The replay includes the failed edits and the original model messages.

## Return Ops

[Inspect the work queue](https://mryakbuilds.github.io/fieldnotes-ai/returns/#desk) · [Local service and tests](https://github.com/MrYakBuilds/return-ops)

Two claims compete for a single balance. Follow a CSV reconciliation, a scoped LangChain lookup and a supervised LangGraph review. Compare both snapshots of RT-108. The public site replays synthetic cases. The separate local API supports operator roles, version checks and audit records.

## From classifiers to agents

[Ten interactive lessons · 双语学习路线](https://mryakbuilds.github.io/fieldnotes-ai/learn/) · [Reproduce locally](labs/)

[2022–24 graduate study](https://mryakbuilds.github.io/fieldnotes-ai/learn/) · [June 2025 to present](https://mryakbuilds.github.io/fieldnotes-ai/learn/#recent)

I studied traditional Chinese medicine datasets, medicinal material images and MRI classification. After working in e-commerce, I began exploring language models and LangChain in 2025. These December 2026 labs reconstruct specific questions from that path.

[Clean duplicate records](labs/alignment.py), [check SKU and market evidence](labs/listings.py) or [shift text annotations by a row](https://mryakbuilds.github.io/fieldnotes-ai/learn/#pair). The latter drops fusion from 331 to 237 correct out of 360. The input is a digits proxy, with no medical images.

Reverse a route, shift a digit, separate synthetic subjects and test a Transformer with and without position signals. Send the resulting metrics through LangChain and a LangGraph review workflow. These are December 2026 reproductions of study topics.

## Can an agent learn to review its own claims?

[Prompt Lab](rsi/) runs a small frozen model as both evidence checker and prompt editor. Review five candidate edits, two rejected changes and every final prediction. On 24 authored holdout claims the seed answered 12 correctly, the adaptive loop 21 and a shuffled control 22. Two incorrect numbers passed the adaptive prompt. Five additional order trials yielded two wins, two ties and a loss. The result motivates stronger numeric checks. It does not establish a general benefit from self-improvement.

[Industrial inspection](vision/inspection.py) ranks 399 KolektorSDD views with part-disjoint folds. Moving from 79 to 118 manual reviews catches just two extra defect views. The replay contains aggregate metrics only. See [data attribution and limitations](docs/research-2026-h2.md).

## Scout and Relay

[**Try Scout ↗**](https://23.95.192.150/scout/) · [中文项目说明](scout/README.zh-CN.md) · [个人博客](https://23.95.192.150/) · [System design](scout/README.md) · [Evaluation data](public/scout/scout-replay/)

Scout is a bilingual research agent with two rounds of live search, a local multilingual vector database and claim-level review. The public demo offers a recorded run with sources and evaluation results. Live generation is currently paused.

**核心项目**　Scout 先检索网页与论文，找出证据空缺，再重新规划查询。点开每条引用可以检查来源，追问时可复用上一轮向量索引。调研报告可以交给 Relay 规划下一步行动，人工审批后再导出。

![Scout desktop with a recorded hybrid retrieval study, supporting sources and query controls](docs/scout.png)

### Engineering evidence

| What to inspect | Implementation |
| --- | --- |
| State transitions and model budget | [Planner, reflection, synthesis and review](scout/research.py) |
| Local vector search | [Multilingual E5, sqlite-vec, BM25 and RRF](scout/retrieval.py) |
| Streaming, isolation and spend limits | [FastAPI service](scout/server.py) |
| Reproducibility | [32 retrieval queries](scout/benchmark.py) and [six live runs](scout/live_eval.py) |
| Failure handling | [Source and review tests](scout/test_research.py) and [HTTP tests](scout/test_api.py) |

The hybrid ranker did **not** beat dense retrieval on this small fixture. Dense placed the intended passage first on 25 of 32 questions, hybrid on 24. Both placed it in the top three 27 times. See [limitations and next experiments](scout/README.md#evaluation-records).

## Run locally

For the full stack follow [Scout setup](scout/README.md#reproduce-on-linux). For a static preview with example replays, run `python -m http.server 8000 --directory public` and open http://localhost:8000. Live requests need the backend. Only public/ belongs in the web root. Switch languages in the header. Edit public/content.mjs to add writing.

Use Node 22+ for the JS tests. For optional browser smoke tests install playwright-core locally, set CHROME_PATH to your browser executable and run `node acceptance.cjs`. It targets the published site unless SITE_URL is set. The optional --live flag spends demo quota.

## Relay and offline tools

Run `node agents/mcp.mjs` to serve both tools over stdio using a minimal [MCP tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools) implementation. Point a local client at Node with the absolute script path as its argument. The exposed tools are plan_task and search_notes. They accept one string parameter named query (1–180 characters). Neither can modify external state.

[Relay](public/relay.mjs) turns a task or Scout findings into an editable plan via DeepSeek. It never sends email or performs external actions. The original deterministic tools in [agents.mjs](public/agents.mjs) remain available via CLI and MCP. They are independent of the live backend.

```sh
node agents/run.mjs assistant "Research MCP and email the team"
node agents/run.mjs research "retrieval RAG"
node --test agents/test.mjs
```

For local inference start [Ollama](https://docs.ollama.com/capabilities/tool-calling) and set OLLAMA_MODEL to an installed tool-capable model. The same two commands then use [the bounded agent loop](agents/run.mjs). Tools have a narrow allowlist, 5 rounds and 6 calls maximum. Logs include step counts. Scout requires a retrieved reference ID on each answer line. This checks provenance, not entailment. No email transport exists. The tests use stub model responses. Live inference has not been benchmarked. These examples are prototypes, not authorization controls.

## Glyph / Frame

Reproduce from the repository root. Install NumPy and scikit-learn in a virtual environment. The committed fixtures were made with scikit-learn 1.9.1.

```sh
python -m pip install numpy scikit-learn==1.9.1
python vision/train.py
node vision/eval.mjs
```

[Glyph](vision/train.py) uses a stratified 75/25 split (seed 42) of sklearn load_digits, not the original UCI train/test split. 5-NN with Euclidean distance correctly classified 443/450 held-out digits. See the confusion matrix in public/digits.json and failed indices in public/report.json.

[Frame](public/vision.mjs) uses fixed-size sliding windows, a perimeter filter, non-maximum suppression and 5-NN. Each of 150 synthetic scenes contains three held-out digits. Greedy one-to-one matching requires a correct class and IoU >= 0.5. With NMS 0.35, 433 TP, 72 FP and 17 FN. These are development results on clean separated digits. For the initial baseline remove the spill < 25 condition in detect and rerun the evaluation. This does not estimate performance on natural images.

## Attribution

Digits are a re-encoded and repartitioned subset of E. Alpaydin & C. Kaynak, [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), distributed via [scikit-learn](https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_digits.html). Synthetic layouts are generated in the browser. Sources for the research notes are linked in the interface and public/agents.mjs.

The artwork is a procedurally sampled trefoil. Prompt Lab and the inspection page replay recorded results. Scout live inference and retrieval run on the original backend. The GitHub Pages mirror never receives model credentials.
