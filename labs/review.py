"""Turn a classifier report into a source-backed review. No LLM or network."""
import json
from pathlib import Path
from typing import TypedDict
from langchain_core.runnables import RunnableLambda
from langgraph.graph import StateGraph, START, END

OUT = Path(__file__).resolve().parents[1] / "public" / "learn"
SOURCES = {
    "split": "Group images by subject before scoring on unseen subjects.",
    "shift": "Test a fixed translation before claiming robustness.",
    "scope": "Keep synthetic results separate from patient outcomes.",
}


class State(TypedDict, total=False):
    report: dict
    citations: list[str]
    decision: str
    trace: list[str]


def retrieve(report):
    flags = []
    if report.get("shared", 0) > 0:
        flags.append("split")
    if report.get("loss_pp", 0) >= 10:
        flags.append("shift")
    if report.get("synthetic"):
        flags.append("scope")
    return [(tag, SOURCES[tag]) for tag in flags]


def cite(items):
    return [f"[{tag}] {text}" for tag, text in items]


chain = RunnableLambda(retrieve) | RunnableLambda(cite)


def inspect(s: State):
    return {"citations": chain.invoke(s["report"]), "trace": ["inspect"]}


def route(s: State):
    r = s["report"]
    if r.get("shared", 0) > 0:
        return "resplit"
    if (not {"shared", "loss_pp", "synthetic"} <= r.keys()
            or type(r["shared"]) is not int or r["shared"] != 0
            or type(r["loss_pp"]) not in (int, float) or not 0 <= r["loss_pp"] <= 100
            or type(r["synthetic"]) is not bool or s["citations"]):
        return "review"
    return "draft"


def finish(action):
    def node(s: State):
        return {"decision": action, "trace": s["trace"] + [action]}
    return node


def build():
    g = StateGraph(State)
    g.add_node("inspect", inspect)
    g.add_edge(START, "inspect")
    actions = ["resplit", "review", "draft"]
    for action in actions:
        g.add_node(action, finish(action))
        g.add_edge(action, END)
    g.add_conditional_edges("inspect", route, actions)
    return g.compile()


if __name__ == "__main__":
    graph = build()
    data = json.loads((OUT / "models.json").read_text())
    d = data["digits"]
    loss = round(100 * (d["clean"]["cnn"] - d["shift"]["cnn"]) / d["n"], 2)
    reports = {
        "slice": {"shared": data["split"]["slice"]["shared"], "synthetic": True},
        "group": {"shared": data["split"]["group"]["shared"], "synthetic": True},
        "digits": {"loss_pp": loss, "synthetic": False},
        "missing": {},
        "boundary": {"shared": 0, "synthetic": False, "loss_pp": 10},
        "control": {"shared": 0, "synthetic": False, "loss_pp": 9.9},
    }
    runs = {key: graph.invoke({"report": r}) for key, r in reports.items()}
    assert [r["decision"] for r in runs.values()] == [
        "resplit", "review", "review", "review", "review", "draft"]
    assert len(runs["slice"]["citations"]) == 2
    assert runs["missing"]["citations"] == []
    (OUT / "review.json").write_text(json.dumps(runs, indent=2) + "\n", encoding="utf-8")
    print("Verified six classifier review paths.")
