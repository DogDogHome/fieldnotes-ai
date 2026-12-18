"""ASGI-level coverage of the public interface. No real provider or credentials."""

import json
import os
import unittest
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import httpx

os.environ.setdefault("DEEPSEEK_API_KEY", "offline-tests")
import server
from research import Research


async def fake_run(self, question, language):
    old = len(self.index.rows)
    await self.emit("plan", reused=old)
    self.index.add(
        [
            {
                "title": "Evaluation",
                "url": "https://example.org/evaluation",
                "text": "Measure document relevance and citation support separately.",
                "provider": "Fixture",
            }
        ]
    )
    return self.final(
        [{"text": "example", "refs": [1]}],
        list(self.index.rows.values()),
        1,
        "complete",
        "",
    )


class APITests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.enterContext(patch.object(server, "ROOT", Path(self.temp.name)))
        self.enterContext(patch.object(Research, "run", fake_run))
        await self.enterAsyncContext(server.lifespan(server.app))
        self.client = await self.enterAsyncContext(
            httpx.AsyncClient(
                transport=httpx.ASGITransport(app=server.app),
                base_url="http://local",
                headers={"X-Scout": "1", "X-Scout-Session": "a"},
            )
        )

    async def query(self, **kwargs):
        r = await self.client.post(
            "/api/research", json={"question": "relevance", **kwargs}
        )
        self.assertEqual(r.status_code, 200)
        return [json.loads(line) for line in r.text.splitlines()]

    async def test_cache(self):
        self.assertFalse((await self.query())[-1]["cached"])
        self.assertTrue((await self.query())[-1]["cached"])
        with closing(server.ledger()) as db:
            self.assertEqual(db.execute("select count(*) from usage").fetchone()[0], 1)

    async def test_session_isolation(self):
        run = (await self.query())[-1]["report"]["handle"]
        self.client.headers["X-Scout-Session"] = "b"
        bad = await self.client.post(
            "/api/research", json={"question": "relevance", "parent": run}
        )
        self.assertEqual(bad.status_code, 404)
        self.assertFalse((await self.query())[-1]["cached"])

    async def test_followup(self):
        run = (await self.query())[-1]["report"]["handle"]
        reply = await self.query(parent=run, question="citation support")
        self.assertEqual(reply[1]["reused"], 1)
        self.assertNotEqual(run, reply[-1]["report"]["handle"])

    async def test_expired(self):
        run = (await self.query())[-1]["report"]["handle"]
        for path in server.ROOT.glob("run-*.sqlite"):
            os.utime(path, (1, 1))
        server.expire()
        response = await self.client.post(
            "/api/research", json={"question": "relevance", "parent": run}
        )
        self.assertEqual(response.status_code, 410)

    async def test_schema_and_budget(self):
        response = await self.client.post(
            "/api/research", json={"question": "query", "model": "other"}
        )
        self.assertEqual(response.status_code, 422)
        with patch.object(server, "PER_IP", 1):
            await self.query()
            denied = await self.client.post(
                "/api/plan", json={"task": "a different task"}
            )
            self.assertEqual(denied.status_code, 429)

    async def test_untrusted_output(self):
        with patch.object(Research, "ask", side_effect=ValueError("PRIVATE_TEST_BODY")):
            response = await self.client.post(
                "/api/plan", json={"task": "review documentation"}
            )
            self.assertEqual(response.status_code, 502)
            self.assertNotIn("PRIVATE_TEST_BODY", response.text)
