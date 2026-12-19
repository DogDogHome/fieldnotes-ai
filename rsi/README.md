# Prompt Lab · Bounded prompt self-improvement

[Interactive replay](https://mryakbuilds.github.io/fieldnotes-ai/rsi/) · [中文研究笔记](../docs/research-2026-h2.md) · [Fixture](cases.tsv) · [Run](../public/rsi/run.json) · [Order checks](../public/rsi/orders.json)

Does feedback help a small model choose better evidence-checking instructions than shuffling those same instructions? One model acts as verifier and editor. Model weights, ten available clauses, labels, evaluator and acceptance rule stay fixed. This is a narrow prompt-level experiment. The optimizer never edits itself or the Scout service.

## Results

| Search | Dev correct | Held-out correct | Unsupported approved on holdout | Project transfer correct |
|---|---:|---:|---:|---:|
| Initial | 9/16 | 12/24 | 0/12 | 4/8 |
| Adaptive | 16/16 | 21/24 | 2/12 | 7/8 |
| Shuffled | 16/16 | 22/24 | 0/12 | 6/8 |

The seed always said no on holdout. The adaptive verifier confused a shipping fee with the box price and on-time deliveries with late ones. The shuffled method won the primary comparison. All figures are local demonstrations, not production accuracy. No online prompts were changed.

## Protocol

1. Expand 32 original passages to 64 balanced decisions. Keep both claims for each passage together. Fit has eight passages, validation eight, holdout twelve and transfer four. Transfer uses authored claims based on the public Scout benchmark, Relay behavior and run records. These are not user logs.
2. Each adaptive round scores the current parent on fit. The editor sees only the inherited text and error counts by family and desired answer. Constrained decoding selects a single unused clause. The control tries a seeded permutation with no fit feedback.
3. Score one candidate per arm per round for five rounds. Keep the change only if validation correct count rises and false approvals do not increase. Otherwise continue from the same parent. Each arm has the same number of candidates, not equal inference cost.
4. Freeze both prompts before querying holdout or transfer. Exact local requests are cached. A server error aborts the run. The main run used 309 uncached requests and 29,085 reported tokens. The output contains decisions and prompts, no hidden reasoning.
5. A separate exploratory run varied the editor menu and control order with seeds 20–24 after observing the primary result. Adaptive won twice, tied twice and lost once. The same holdout was reused. These checks cannot be treated as independent confirmation. The menu order, backend and prefix cache can affect small-model outputs even at zero temperature.

## Run without credentials

Use Python 3.11+ and a local [llama.cpp](https://github.com/ggml-org/llama.cpp/releases/tag/b13508) server. The recorded run used [Qwen3-0.6B Q8_0](https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/tree/23749fefcc72300e3a2ad315e1317431b06b590a), Vulkan, four CPU threads and a single inference slot. Download the model separately. From the repository root, start the server in one terminal.

~~~sh
llama-server -m Qwen3-0.6B-Q8_0.gguf --offline --host 127.0.0.1 --port 18741 --no-webui --reasoning off -ngl 99 -t 4 -np 1 -c 4096 --alias local
~~~

In another terminal run the experiment. Default output goes outside the published replay directory.

~~~sh
python rsi/loop.py --model-label "Qwen3-0.6B Q8_0 · llama.cpp b13508"
python rsi/sensitivity.py
~~~

Stop the server when done. The Python client talks only to loopback. No model or network is required for replay integrity tests.

~~~sh
python -m unittest discover -s rsi -v
python -m http.server 8000 --bind 127.0.0.1 --directory public
~~~

Open [the local replay](http://127.0.0.1:8000/rsi/). Inspect the second round for an example of a higher score rejected by the false-approval constraint.
