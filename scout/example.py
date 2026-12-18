"""Create a real, replayable run from a public demo question, without publishing credentials."""

import asyncio
import json
import os
import sys
import tempfile
from pathlib import Path

import httpx
from research import Research
from retrieval import Embedder, Index

QUESTIONS = {
    "zh": "RAG 系统里，混合检索能改善哪些问题？有哪些评测证据和局限？",
    "en": "How should AI agents be evaluated beyond a single successful tool call?",
}


async def main(lang):
    question = QUESTIONS[lang]
    encoder = Embedder(os.getenv("MODEL_DIR", "model"))
    events = []

    async def emit(stage, **data):
        if stage == "rank":
            data.pop("sources", None)
        events.append({"stage": stage, **data})
        print(events[-1], flush=True)

    with tempfile.TemporaryDirectory() as td:
        idx = Index(Path(td) / "run.db", encoder)
        async with httpx.AsyncClient(timeout=40) as client:
            task = Research(os.environ["DEEPSEEK_API_KEY"], idx, client, emit)
            report = await task.run(question, lang)
        idx.close()
    print(report["metrics"], report["claims"], flush=True)
    if report["status"] != "complete":
        raise SystemExit("no supported claims")
    Path("sample-" + lang + ".json").write_text(
        json.dumps(
            {"question": question, "events": events, "report": report},
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf8",
    )


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1]))
