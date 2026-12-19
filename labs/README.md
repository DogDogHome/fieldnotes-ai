# From classifiers to agents

[七节双语交互教程 · Open the course](https://mryakbuilds.github.io/fieldnotes-ai/learn/) · Reproductions published December 2026

I started with a question about evaluation. How can a nearest neighbour be perfect on random labels? The answer became a rule in a review workflow.

| Experiment | Change one thing | Inspect |
| --- | --- | --- |
| [Text](classify.py) | Reverse two cities | Bag-of-words predictions cannot distinguish directions |
| [Digits](classify.py) | Move test images one pixel | 3-NN versus two convolutions, identical held-out indices |
| [MRI study design](classify.py) | Separate synthetic identities | Overlap, number of independent subjects, accuracy |
| [Transformer](classify.py) | Add position embeddings | Same pairs, seed and mean pooling |
| [LangChain](review.py) | Remove report fields | Matching rule IDs can disappear |
| [LangGraph](review.py) | Compare 9.9 and 10 percentage points | Draft versus review at an illustrative threshold |
| [Prompt Lab](../rsi/) | Shuffle the edit order | False approvals and held-out checks |

### Reproduce from the repository root

Use separate environments for the two scripts. The checked-in JSON supports replay without Python, hosted inference or keys.

```sh
uv run --no-project --python 3.15 --with numpy==2.5.4 --with torch==2.15.0 --with scikit-learn==1.9.1 python labs/classify.py
uv run --no-project --python 3.12 --with langchain-core==1.9.5 --with langgraph==1.3.5 python labs/review.py
python labs/test_replay.py
python -m http.server 8080 --bind 127.0.0.1 --directory public
```

Open [localhost](http://127.0.0.1:8080/learn/). The first script writes [model results](../public/learn/models.json), then the second reads them and writes [decision traces](../public/learn/review.json). Numerical results may vary across systems. The rulebook lives in the source. This is a bounded deterministic workflow. Only the separate Prompt Lab uses a language model.

### Data and limitations

- [UCI Optical Recognition of Handwritten Digits](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits), E. Alpaydin and C. Kaynak, via [scikit-learn load_digits](https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_digits.html). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Only aggregate results are published here. A stratified random split cannot establish writer independence.
- Route pairs are fabricated. Seed 41 is fixed. The simple first-token rule solves the task exactly. See [Attention Is All You Need](https://arxiv.org/abs/1706.03762) for positional encoding.
- The MRI lesson uses synthetic vectors and random labels. No scans, diagnoses or patient outcomes. For a standalone metadata check see [Split Review](https://github.com/MrYakBuilds/Quantum-Ecosystem-for-Efficient-Medical-Imaging/blob/master/review_split.py).
- [LangGraph workflows and agents](https://docs.langchain.com/oss/python/langgraph/workflows-agents) describes the routing pattern. The graph checks six illustrative reports and never executes an external action.
