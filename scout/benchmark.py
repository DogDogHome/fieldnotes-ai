"""A deliberately small, inspectable smoke benchmark, not a general quality claim."""

import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from retrieval import Embedder, Index

# One intended document per question, with independent English and Chinese phrasing.
FIXTURES = [
    (
        "BM25",
        "Inverse document frequency, term saturation and length normalization score lexical matches.",
        "How does BM25 account for document length?",
        "什么排序方法对长文档的关键词频次做归一化？",
    ),
    (
        "Cosine",
        "Semantic similarity is the dot product of normalized embedding vectors.",
        "How is cosine similarity calculated?",
        "向量归一化后如何衡量语义相近程度？",
    ),
    (
        "RRF",
        "Reciprocal rank fusion combines ordered results without comparing raw retrieval scores.",
        "How can I merge rankings on incompatible scales?",
        "不同检索器的分值量纲不一致，怎样合并名次？",
    ),
    (
        "NMS",
        "Non-maximum suppression discards overlapping lower-scoring bounding boxes.",
        "NMS for repeated object detections",
        "同一个目标被画了好几个框怎么去重？",
    ),
    (
        "IoU",
        "Intersection over union measures the area shared by boxes divided by total covered area.",
        "IoU area ratio for boxes",
        "如何计算两个矩形重叠面积和并集的比值？",
    ),
    (
        "MRR",
        "Mean reciprocal rank averages the inverse position of the first relevant result.",
        "Metric for the position of the first relevant item",
        "第一个相关结果排得靠前吗？用什么指标评估？",
    ),
    (
        "Tool approval",
        "Before a consequential action such as payment, require explicit human confirmation.",
        "How to keep a person in control before spending money?",
        "智能助手付款前怎么要求人工确认？",
    ),
    (
        "Grounding",
        "Verify claim support against cited excerpts, not just whether citation IDs exist.",
        "Can a real reference still fail to support a statement?",
        "引用存在但原文没有支持结论怎么办？",
    ),
    (
        "Idempotency",
        "A unique operation key prevents duplicate side effects on retries.",
        "Avoid charging twice when retrying a request",
        "如何防止重复请求导致重复扣款？",
    ),
    (
        "Token budget",
        "Limit model input and output tokens per run to bound inference cost.",
        "Limit inference spending per run",
        "怎样限制每轮生成的费用？",
    ),
    (
        "Query expansion",
        "Add synonyms or alternative phrasing before searching for documents.",
        "Use synonyms to broaden a search",
        "先用同义词改写问题再查资料",
    ),
    (
        "Chunk overlap",
        "Adjacent text segments share context so a sentence at a boundary stays intact.",
        "What if a sentence gets cut at a chunk boundary?",
        "文本切分时怎么避免句子在边界被截断？",
    ),
    (
        "Quantization",
        "Reduce numeric precision of weights for smaller model files.",
        "Shrink a neural network by storing weights in fewer bits",
        "权重低比特化能缩小文件吗？",
    ),
    (
        "F1",
        "The harmonic mean of precision and recall balances false positives and misses.",
        "Harmonic mean metric for precision and recall",
        "查准率和召回率的调和平均数",
    ),
    (
        "Cache",
        "Reuse an identical previous response within its freshness window to reduce latency.",
        "Reuse a result before it expires",
        "相同问题如何避免重复生成答案？",
    ),
    (
        "Prompt injection",
        "Untrusted web pages can contain malicious instructions that try to override a system message.",
        "What if a webpage tells the model to ignore its instructions?",
        "网页包含诱导模型忽略系统指令的攻击",
    ),
]


def evaluate():
    encoder = Embedder(os.environ.get("MODEL_DIR", "model"))
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "bench.sqlite"
        db = Index(path, encoder)
        db.add(
            [
                {
                    "title": t,
                    "text": d,
                    "url": f"https://example.org/{i}",
                    "provider": "fixture",
                }
                for i, (t, d, _, _) in enumerate(FIXTURES)
            ]
        )
        db.close()
        db = Index(path, encoder)
        results = []
        for title, _, en, zh in FIXTURES:
            for lang, q in (("zh", zh), ("en", en)):
                row = {"target": title, "query": q, "lang": lang}
                for mode in ("lexical", "dense", "hybrid"):
                    docs = db.rank(q, len(FIXTURES), mode, diverse=False)
                    row[mode] = next(
                        (i for i, d in enumerate(docs, 1) if d["title"] == title), None
                    )
                results.append(row)
        db.close()
    summary = {}
    for mode in ("lexical", "dense", "hybrid"):
        ranks = [r[mode] for r in results]
        summary[mode] = {
            "hit1": sum(r == 1 for r in ranks) / len(ranks),
            "hit3": sum(bool(r and r <= 3) for r in ranks) / len(ranks),
            "mrr": sum(1 / r if r else 0 for r in ranks) / len(ranks),
        }
    print(summary)
    Path("benchmark.json").write_text(
        json.dumps({"summary": summary, "rows": results}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


if __name__ == "__main__":
    evaluate()
