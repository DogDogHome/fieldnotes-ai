import json
from pathlib import Path
import unittest

root = Path(__file__).resolve().parents[1] / "public" / "learn"
data = json.loads((root / "models.json").read_text())
runs = json.loads((root / "review.json").read_text())


class Replay(unittest.TestCase):
    def test_alignment(self):
        study = json.loads((root / "alignment.json").read_text(encoding="utf-8"))
        c = study["catalog"]
        self.assertEqual(c["raw"], sum(c[k] for k in ("kept","missing","duplicates","conflict_rows")))
        self.assertEqual(c["kept"], c["train"] + c["n"])
        self.assertEqual(c["correct"], sum(r["predicted"] == r["expected"] for r in c["examples"]))
        a = study["paired"]
        self.assertEqual(a["aligned"]["mismatched"], 0)
        self.assertEqual(a["offset"]["mismatched"], a["n"])
        self.assertGreater(a["aligned"]["fusion"], a["offset"]["fusion"])

    def test_listings(self):
        rows = json.loads((root / "listings.json").read_text())
        self.assertEqual([r["status"] for r in rows], ["match","conflict","conflict","match","review","review"])
        self.assertEqual([r["sources"] for r in rows], [["A1"],["A2"],["A2"],["C1"],[],[]])

    def test_routes(self):
        r = data["route"]
        rows = {x["route"]: x for x in r["examples"]}
        self.assertEqual(len(rows), r["n"])
        for row in rows.values():
            reverse = " to ".join(reversed(row["route"].split(" to ")))
            self.assertEqual(row["bow"], rows[reverse]["bow"])
        for key in ["bow", "position", "unordered"]:
            self.assertEqual(r[key], sum(x[key] == x["gold"] for x in rows.values()))

    def test_grouping(self):
        split = data["split"]
        self.assertEqual(split["group"]["shared"], 0)
        self.assertEqual(split["slice"]["shared"], 120)
        self.assertEqual(runs["slice"]["decision"], "resplit")
        self.assertEqual(runs["group"]["decision"], "review")

    def test_graph(self):
        d = data["digits"]
        loss = (d["clean"]["cnn"] - d["shift"]["cnn"]) * 100 / d["n"]
        self.assertAlmostEqual(loss, runs["digits"]["report"]["loss_pp"], places=2)
        for case in ["missing", "boundary", "digits"]:
            self.assertEqual(runs[case]["decision"], "review")
        self.assertEqual(runs["control"]["decision"], "draft")


if __name__ == "__main__":
    unittest.main()
