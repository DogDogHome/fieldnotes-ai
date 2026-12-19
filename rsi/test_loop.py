import json
import hashlib
import unittest
from pathlib import Path
import loop

class Replay(unittest.TestCase):
    def test_splits(self):
        rows = loop.load_cases()
        self.assertEqual(len(rows),64)
        self.assertEqual(len(set(x['evidence'] for x in rows)),32)
        for passage in set(r['evidence'] for r in rows):
            group=[r for r in rows if r['evidence']==passage]
            self.assertEqual(len(set(r['split'] for r in group)),1)
            self.assertEqual(set(r['label'] for r in group),{'Y','N'})

    def test_rollback(self):
        old=dict(correct=12,false_yes=0)
        self.assertEqual(loop.verdict(old,dict(correct=13,false_yes=1)), 'precision_guard')
        self.assertEqual(loop.verdict(old,old), 'no_gain')
        self.assertEqual(loop.verdict(old,dict(correct=13,false_yes=0)), 'accept')

    def test_fixed_replay(self):
        base=Path(__file__).resolve().parents[1]/"public"/"rsi"
        d=json.loads((base/"run.json").read_text(encoding="utf8"))
        self.assertEqual(d["edits"],loop.EDITS)
        self.assertEqual(d["seed"],loop.SEED)
        rows=loop.load_cases()
        self.assertEqual(d["fixture_sha256"],hashlib.sha256((loop.HERE/"cases.tsv").read_bytes().replace(b"\r\n",b"\n")).hexdigest())
        for split, subset in d["cases"].items():
            self.assertEqual(subset,[r for r in rows if r['split']==split])
        def check(s, v):
            p=v['predictions']
            gold=''.join(x['label'] for x in d['cases'][s])
            self.assertEqual(len(gold),len(p))
            self.assertEqual(len(gold),v['n'])
            self.assertFalse(set(p)-set('YN'))
            self.assertEqual(sum(x==y for x,y in zip(p,gold)),v['correct'])
            self.assertEqual(sum(x=='Y' and y=='N' for x,y in zip(p,gold)),v['false_yes'])
        for m in d['methods'].values():
            parent=[]
            old=m['baseline']
            check('dev',old)
            self.assertEqual(len(m['rounds']),loop.ROUNDS)
            for r in m['rounds']:
                self.assertEqual(r['parent'],parent)
                check('dev',r['result'])
                self.assertEqual(loop.verdict(old,r['result']),r['decision'])
                if r['decision']=='accept':
                    old=r['result']
                    parent.append(r['edit'])
            self.assertEqual(m['selected'],parent)
        for split, runs in d['final'].items():
            for result in runs.values(): check(split,result)
        orders=json.loads((base/"orders.json").read_text(encoding="utf8"))
        self.assertEqual({(x['order'],x['method']) for x in orders},{(n,k) for n in range(20,25) for k in ('adaptive','random')})
        for item in orders:
            for split in ('test','transfer'): check(split,item[split])

    def test_fit_only(self):
        class Fake:
            def choose(self, system, body, choices):
                seen.append(body)
                return choices[0]
        seen=[]
        loop.optimize(Fake(),[dict(evidence='FIT',claim='one',label='N',family='scope')],
                      [dict(evidence='DEV',claim='two',label='Y',family='scope')], True)
        self.assertTrue(any('Mistakes by topic' in x for x in seen))
        self.assertTrue(all('DEV' not in x for x in seen if 'Mistakes by topic' in x))
