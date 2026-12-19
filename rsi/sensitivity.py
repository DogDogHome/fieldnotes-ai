"""Post-hoc candidate-order sensitivity. Never reselect prompts on final labels."""
import argparse
import json
from pathlib import Path
from loop import run, LocalModel

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port",type=int,default=18741)
    ap.add_argument("--output",type=Path,default=Path("orders.json"))
    args = ap.parse_args()
    variants=[]
    for seed in range(20,25):
        trial = run(LocalModel(args.port), seed)
        for name, method in trial["methods"].items():
            variants.append(dict(order=seed, method=name, selected=method["selected"],
                                 edits=[r["edit"] for r in method["rounds"]],
                                 decisions=[r["decision"] for r in method["rounds"]],
                                 test=trial["final"]["test"][name], transfer=trial["final"]["transfer"][name]))
        print("order",seed,trial["final"]["test"],flush=True)
    args.output.write_text(json.dumps(variants,indent=2)+"\n", encoding="utf8")
