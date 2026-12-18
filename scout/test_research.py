import os
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import httpx
from research import Research, chunks, citations, safe_url
from retrieval import Embedder, Index, fusion, tokenize


class GuardTests(unittest.TestCase):
    def test_citation_shape(self):
        for refs in ([0], [-1], [2], [True], ["1"], [], [1, 2], "1", None):
            self.assertEqual(
                citations({"claims": [{"text": "x", "refs": refs}]}, [{}]), ([], 1)
            )

    def test_citation_dedup(self):
        self.assertEqual(
            citations({"claims": [{"text": "x", "refs": [1, 1]}]}, [{}])[0][0]["refs"],
            [1],
        )

    def test_bad_links(self):
        for url in (
            "javascript:alert(1)",
            "http://localhost",
            "https://127.0.0.1",
            "http://192.168.0.1",
            "http://user@evil.example",
            "http://10.0.0.1:80/",
        ):
            self.assertFalse(safe_url(url))

    def test_chunks(self):
        self.assertEqual(
            chunks(
                [{"url": "https://example.com", "title": "hello", "snippet": "short"}],
                "test",
            ),
            [],
        )
        self.assertLessEqual(
            len(
                chunks(
                    [
                        {
                            "url": "https://example.com",
                            "title": "t",
                            "content": "a" * 9000,
                        }
                    ],
                    "test",
                )
            ),
            3,
        )

    def test_chinese_tokens(self):
        self.assertIn("检索", tokenize("混合检索系统"))

    def test_fusion(self):
        self.assertEqual(fusion([1, 2, 3], [2, 4, 5])[0], 2)


class Pipeline(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        cls.encoder = Embedder(os.environ.get("MODEL_DIR", "model"))

    async def asyncSetUp(self):
        self.tmp = TemporaryDirectory()
        self.path = Path(self.tmp.name) / "a.sqlite"
        self.idx = Index(self.path, self.encoder)

    async def asyncTearDown(self):
        self.idx.close()
        self.tmp.cleanup()

    async def test_storage(self):
        doc = {
            "title": "Budget",
            "text": "Limit model tokens per request",
            "provider": "fixture",
            "url": "https://example.com",
        }
        self.idx.add([doc, doc])
        self.idx.close()
        self.idx = Index(self.path, self.encoder)
        self.assertEqual(len(self.idx.rows), 1)
        self.assertEqual(self.idx.rank("限制模型调用成本")[0]["title"], "Budget")
        other = Index(Path(self.tmp.name) / "b.sqlite", self.encoder)
        self.assertEqual(other.rank("budget"), [])
        other.close()

    async def simulate(self, web=True, approve=True):
        stages = []
        plans = iter(
            [
                {"web": "alpha", "academic": "x"},
                {"web": "beta", "academic": "y"},
                {"claims": [{"refs": [1], "text": "A"}, {"refs": [900], "text": "B"}]},
                {"supported": [0] if approve else []},
            ]
        )

        async def emit(stage, **data):
            stages.append(stage)

        def handler(req):
            if req.url.host == "api.openalex.org":
                self.assertNotIn("authorization", req.headers)
                return httpx.Response(503)
            if req.url.path.endswith("/search"):
                return httpx.Response(
                    200,
                    json={
                        "results": [
                            {
                                "title": "T",
                                "url": "https://example.org",
                                "snippet": "This is an excerpt about a controlled testing procedure.",
                            }
                        ]
                        if web
                        else []
                    },
                )
            return httpx.Response(
                200,
                json={
                    "choices": [
                        {"message": {"content": __import__("json").dumps(next(plans))}}
                    ],
                    "usage": {"total_tokens": 50},
                },
            )

        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            task = Research("fixture", self.idx, client, emit)
            report = await task.run("what is tested?", "en")
        self.assertEqual(stages[:4], ["plan", "search", "reflect", "rank"])
        return report

    async def test_degraded_provider_and_review(self):
        result = await self.simulate()
        self.assertEqual(result["metrics"]["calls"], 4)
        self.assertEqual(result["metrics"]["retained"], 1)
        self.assertEqual(result["metrics"]["proposed"], 2)

    async def test_abstention(self):
        report = await self.simulate(web=False)
        self.assertEqual(report["status"], "no_evidence")
        self.assertEqual(report["metrics"]["calls"], 2)

    async def test_reviewer_veto(self):
        self.assertEqual((await self.simulate(approve=False))["status"], "insufficient")


class Budget(unittest.TestCase):
    def test_quota_and_rollover(self):
        from contextlib import closing
        from unittest.mock import patch

        import server

        with (
            TemporaryDirectory() as tmp,
            patch.object(server, "ROOT", Path(tmp)),
            patch.object(server, "PER_IP", 1),
            patch.object(server, "PER_DAY", 2),
        ):
            with closing(server.ledger()) as db:
                db.execute("CREATE TABLE usage(day INTEGER, client TEXT)")
            self.assertTrue(server.reserve("a", 0))
            self.assertFalse(server.reserve("a", 1))
            self.assertTrue(server.reserve("b", 2))
            self.assertFalse(server.reserve("c", 3))
            self.assertTrue(server.reserve("c", 86400))
