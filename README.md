# Fieldnotes AI · DogDogHome

A bilingual engineering notebook and four small, reproducible projects. No account, browser API key or hosted model is required for the demos.

## Run locally

Use Node 22+ and Python 3.11+. From the repository root run `python -m http.server 8000 --directory public` and open http://localhost:8000. Switch languages in the header. Edit public/content.mjs to add writing. Only public/ belongs on the web server.

## Relay / Scout

Run `node agents/mcp.mjs` to serve both tools over stdio using a minimal [MCP tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools) implementation. Point a local client at Node with the absolute script path as its argument. The exposed tools are plan_task and search_notes. They accept one string parameter named query (1–180 characters). Neither can modify external state.

[Relay task planner](public/agents.mjs) converts a request into an approval state. [Scout evidence retrieval](public/agents.mjs) ranks six attributed bilingual notes using inverse document frequency. No external actions are wired up. The website runs deterministic previews, not an LLM.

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

The artwork is a procedurally sampled trefoil. All rendering, retrieval and vision calculations in the public demo run locally in the browser.
