"""Opt-in metered benchmark. Saves aggregate telemetry only, never input pages or raw outputs."""

import asyncio
import json
import os
import time
from pathlib import Path
from tempfile import TemporaryDirectory

import httpx
from research import Research
from retrieval import Embedder, Index

CASES = [
    ("zh", "在 RAG 中，如何区分文档召回率和生成答案忠实度？"),
    ("en", "How does reciprocal rank fusion combine retrieval lists?"),
    ("zh", "比较 AI Agent 实验中的 pass@k 和 pass^k，哪些任务适合后者？"),
    ("en", "What does the COCO object detection benchmark measure beyond IoU 0.5?"),
    ("zh", "向量模型量化可能如何影响向量检索的性能？"),
    (
        "en",
        "Which evaluation methods reveal hallucinated references in language models?",
    ),
]


async def main():
    if os.getenv("RUN_LIVE_EVAL") != "yes":
        raise SystemExit(
            "Set RUN_LIVE_EVAL=yes to opt into six billable DeepSeek runs."
        )
    encoder = Embedder(os.getenv("MODEL_DIR", "model"))
    results = []
    for lang, query in CASES:
        events = {}

        async def emit(stage, events=events, **data):
            events[stage] = data

        row = {"query": query, "lang": lang, "status": "failed"}
        with TemporaryDirectory() as td:
            idx = Index(Path(td) / "test.sqlite", encoder)
            try:
                async with httpx.AsyncClient(timeout=30) as client:
                    run = Research(os.environ["DEEPSEEK_API_KEY"], idx, client, emit)
                    report = await asyncio.wait_for(run.run(query, lang), 110)
                row.update(report["metrics"])
                row.update(
                    status=report["status"],
                    reformulated=events["plan"]["query"] != events["reflect"]["query"],
                    valid_ids=sum(
                        all(1 <= n <= len(report["sources"]) for n in c["refs"])
                        for c in report["claims"]
                    ),
                    cited_urls=len(
                        {
                            report["sources"][n - 1]["url"]
                            for c in report["claims"]
                            for n in c["refs"]
                        }
                    ),
                )
            except Exception as exc:  # noqa: BLE001 - preserve failures in the evaluation denominator
                row["error_type"] = type(exc).__name__
            finally:
                idx.close()
        results.append(row)
        print(row, flush=True)
        Path("live-eval.json").write_text(
            json.dumps(
                {"date": time.strftime("%Y-%m-%d", time.gmtime()), "cases": results},
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf8",
        )


if __name__ == "__main__":
    asyncio.run(main())
