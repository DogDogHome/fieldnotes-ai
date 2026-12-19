"""Offline LangChain example. All product records and claims are fictional."""
from pathlib import Path
import json
from langchain_core.runnables import RunnableLambda

# sku, market, valid from, per-pack count, evidence reference
SHEETS = [
    ("BOX-S", "CN", "2025-04-01", 12, "A1"),
    ("BOX-S", "CN", "2025-07-01", 10, "A2"),
    ("BOX-L", "CN", "2025-07-01", 20, "B1"),
    ("BOX-S", "EU", "2025-07-01", 12, "C1"),
]
CASES = [
    ("BOX-S", "CN", "2025-06-30", 12),
    ("BOX-S", "CN", "2025-07-01", 12),
    ("BOX-S", "CN", "2025-07-01", 20),
    ("BOX-S", "EU", "2025-07-01", 12),
    ("BOX-S", "JP", "2025-07-01", 12),
    ("BOX-L", "CN", "2025-06-30", 20),
]


def retrieve(case, sheets=SHEETS):
    sku, market, date, _ = case
    matches = [s for s in sheets if s[:2] == (sku, market) and s[2] <= date]
    latest = max((s[2] for s in matches), default=None)
    return case, [s for s in matches if s[2] == latest]


def check(payload):
    case, candidates = payload
    counts = {s[3] for s in candidates}
    if len(counts) != 1:
        verdict = "review"
    else:
        verdict = "match" if case[3] in counts else "conflict"
    return {"claim": case, "sources": [s[4] for s in candidates], "status": verdict,
            "pack": next(iter(counts)) if len(counts) == 1 else None}


chain = RunnableLambda(retrieve) | RunnableLambda(check)

if __name__ == "__main__":
    results = [chain.invoke(c) for c in CASES]
    assert [r["status"] for r in results] == [
        "match", "conflict", "conflict", "match", "review", "review"]
    ambiguous = SHEETS + [("BOX-S", "CN", "2025-07-01", 12, "A3")]
    assert check(retrieve(CASES[1], ambiguous))["status"] == "review"
    output = Path(__file__).resolve().parents[1] / "public" / "learn" / "listings.json"
    output.write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
    print("Six claims and one same-date conflict verified.")
