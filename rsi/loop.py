"""Bounded prompt search. The local model edits and runs the same verifier."""
import argparse
import csv
import hashlib
import json
import random
import time
from collections import Counter
from pathlib import Path
from urllib.request import Request, build_opener, ProxyHandler

HERE = Path(__file__).resolve().parent
SEED = "Is the claim supported by the evidence? Answer Y for yes or N for no."
EDITS = {
    "strict": "Every part must follow from the evidence alone. If anything is missing, select N.",
    "numbers": "Check which number belongs to which item. A swapped quantity means N.",
    "scope": "Reject unjustified generalizations. Keep the original group, conditions and time period.",
    "polarity": "Check for a reversal such as 不, 未, only, no or never. A contradiction means N.",
    "paraphrase": "A faithful paraphrase is Y even if the wording changes.",
    "example": "Example: Evidence: Only Monday is free. Claim: Every day is free. Answer: N.",
    "positive": "Example: Evidence: No cracks found. Claim: Inspectors found no cracks. Answer: Y.",
    "bilingual": "仅依据给定证据判断。直接支持选 Y，矛盾或证据不足选 N。",
    "precision": "Do not assume a plausible statement is true. Look for direct support before saying Y.",
    "recheck": "Verify the subject, attribute and direction together. Similar words alone are not enough.",
}
ROUNDS = 5


def load_cases():
    with (HERE/"cases.tsv").open(encoding="utf8") as handle:
        pairs = list(csv.DictReader(handle, delimiter="\t"))
    if len({r["evidence"] for r in pairs}) != len(pairs):
        raise ValueError("Duplicate evidence")
    result = {}
    for pair in pairs:
        for key, label in (("supported","Y"), ("unsupported","N")):
            row = dict(id=len(result), family=pair["family"], split=pair["split"],
                       evidence=pair["evidence"], claim=pair[key], label=label)
            result[len(result)] = row
    return list(result.values())


class LocalModel:
    def __init__(self, port):
        self.url = f"http://127.0.0.1:{port}/v1/chat/completions"
        self.http = build_opener(ProxyHandler({}))
        self.calls = self.tokens = 0
        self.cache = {}

    def choose(self, instruction, body, choices):
        key = instruction, body, choices
        if key not in self.cache:
            if self.calls >= 650:
                raise RuntimeError("Call budget exhausted")
            grammar = "root ::= " + " | ".join(json.dumps(c) for c in choices)
            payload = dict(model="local", messages=[dict(role="system",content=instruction),
                           dict(role="user",content=body)], grammar=grammar,
                           temperature=0, seed=19, max_tokens=3, stream=False)
            req = Request(self.url, json.dumps(payload).encode(), {"Content-Type":"application/json"})
            with self.http.open(req, timeout=60) as resp:
                value = json.load(resp)
            answer = value["choices"][0]["message"]["content"].strip()
            if len(answer)!=1 or answer not in choices:
                raise ValueError("Invalid constrained generation")
            self.cache[key]=answer
            self.calls += 1
            self.tokens += value["usage"]["total_tokens"]
        return self.cache[key]


def prompt(ids):
    return "\n".join([SEED]+[EDITS[k] for k in ids])


def evaluate(model, ids, rows):
    predictions = "".join(model.choose(prompt(ids),
        "Evidence: "+r["evidence"]+"\nClaim: "+r["claim"]+"\nAnswer:", "YN") for r in rows)
    gold = "".join(r["label"] for r in rows)
    return dict(predictions=predictions, correct=sum(x==y for x,y in zip(predictions,gold)),
                false_yes=sum(x=="Y" and y=="N" for x,y in zip(predictions,gold)),
                n=len(rows))


def propose(model, parent, seen, rows, preds, menu):
    errors = [r for r,p in zip(rows,preds) if p!=r["label"]]
    if not errors:
        return None, {}
    counts = Counter(r["family"]+":"+r["label"] for r in errors)
    choices = [k for k in menu if k not in seen]
    if not choices:
        return None, {}
    # Only aggregate fit feedback reaches the editor. No free-form examples or new code.
    options = "\n".join(f"{chr(65+i)}. {EDITS[k]}" for i,k in enumerate(choices))
    letter = model.choose("Improve this evidence checker. Choose ONE edit to fix the largest"
        " error group. Return the option letter only.",
        f"Current prompt:\n{prompt(parent)}\nMistakes by topic and desired answer: "
        f"{dict(counts)}\n{options}\nBest option:", "ABCDEFGHIJ"[:len(choices)])
    return choices[ord(letter)-65], dict(counts)


def verdict(old, new):
    if new["false_yes"] > old["false_yes"]:
        return "precision_guard"
    if new["correct"] <= old["correct"]:
        return "no_gain"
    return "accept"


def optimize(model, fit, dev, adaptive, order_seed=19):
    menu = list(EDITS)
    if order_seed != 19:
        random.Random(1000+order_seed).shuffle(menu)
    order = list(EDITS)
    random.Random(order_seed).shuffle(order)
    parent, seen, log = [], set(), []
    baseline = current = evaluate(model, parent, dev)
    for rnd in range(ROUNDS):
        if adaptive:
            mistakes = evaluate(model,parent,fit)["predictions"]
            edit, feedback = propose(model,parent,seen,fit,mistakes,menu)
            if not edit:
                break
        else:
            edit, feedback = order[rnd], {}
        seen.add(edit)
        new = parent+[edit]
        result = evaluate(model,new,dev)
        decision = verdict(current,result)
        log.append(dict(parent=parent,edit=edit,feedback=feedback,result=result,decision=decision))
        print("adaptive" if adaptive else "random",rnd+1,edit,result["correct"],decision,flush=True)
        if decision=="accept":
            parent,current = new,result
    return dict(baseline=baseline, rounds=log, selected=parent)


def run(model, order_seed=19):
    start = time.monotonic()
    rows = load_cases()
    splits = {s:[r for r in rows if r["split"]==s] for s in ("fit","dev","test","transfer")}
    methods = {name:optimize(model,splits["fit"],splits["dev"],name=="adaptive",order_seed)
               for name in ("adaptive","random")}
    finalists = {"seed":[], **{k:m["selected"] for k,m in methods.items()}}
    # No selection, retries or further edits are allowed after this point.
    final = {s:{k:evaluate(model,p,splits[s]) for k,p in finalists.items()}
             for s in ("test","transfer")}
    return dict(seed=SEED, edits=EDITS, methods=methods, final=final,
                cases={s:splits[s] for s in ("dev","test","transfer")},
                fixture_sha256=hashlib.sha256((HERE/"cases.tsv").read_bytes().replace(b"\r\n",b"\n")).hexdigest(),
                calls=model.calls,tokens=model.tokens,seconds=round(time.monotonic()-start,2))


if __name__=="__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("--port",type=int,default=18741)
    ap.add_argument("--output",type=Path,default=Path("run.json"))
    ap.add_argument("--model-label",required=True)
    args=ap.parse_args()
    result=run(LocalModel(args.port))
    result["model"]=args.model_label
    print(result["final"],result["calls"],flush=True)
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
