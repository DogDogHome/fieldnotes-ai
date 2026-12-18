"""Run-isolated, disk-backed hybrid retrieval. Embeddings never leave the host."""

import math
import re
import sqlite3
from collections import Counter
from functools import wraps
from pathlib import Path
from threading import RLock
from urllib.parse import urlsplit

import numpy as np
import onnxruntime as ort
import sqlite_vec
from tokenizers import Tokenizer


class Embedder:
    def __init__(self, root):
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = opts.inter_op_num_threads = 1
        self.session = ort.InferenceSession(
            str(Path(root) / "model_quantized.onnx"),
            opts,
            providers=["CPUExecutionProvider"],
        )
        self.tokenizer = Tokenizer.from_file(str(Path(root) / "tokenizer.json"))
        self.tokenizer.enable_truncation(max_length=192)
        self.tokenizer.enable_padding(pad_id=1, pad_token="<pad>")

    def encode(self, texts, query=False):
        vectors = []
        prefix = "query: " if query else "passage: "
        for start in range(0, len(texts), 4):
            batch = self.tokenizer.encode_batch(
                [prefix + t for t in texts[start : start + 4]]
            )
            ids = np.array([s.ids for s in batch], dtype=np.int64)
            mask = np.array([s.attention_mask for s in batch], dtype=np.int64)
            inputs = {
                "input_ids": ids,
                "attention_mask": mask,
                "token_type_ids": np.zeros_like(ids),
            }
            h = self.session.run(
                None, {p.name: inputs[p.name] for p in self.session.get_inputs()}
            )[0]
            v = (h * mask[..., None]).sum(1) / mask.sum(1, keepdims=True)
            v /= np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-8)
            vectors.extend(v.astype("<f4"))
        return vectors


def tokenize(text):
    words = re.findall(r"[a-z0-9]{2,}|[\u3400-\u9fff]+", text.lower())
    return [
        token
        for w in words
        for token in (
            [w[i : i + 2] for i in range(len(w) - 1)]
            if w[0] >= "\u3400" and len(w) > 1
            else [w]
        )
        if token
        not in {"the", "of", "in", "to", "what", "how", "are", "is", "for", "and"}
    ]


def bm25(query, rows):
    docs = {i: Counter(tokenize(d["title"] + " " + d["text"])) for i, d in rows.items()}
    n = len(docs)
    avg = sum(sum(c.values()) for c in docs.values()) / max(n, 1) or 1
    scores = Counter()
    for term in set(tokenize(query)):
        df = sum(term in c for c in docs.values())
        idf = math.log(1 + (n - df + 0.5) / (df + 0.5))
        for i, counts in docs.items():
            if term in counts:
                f = counts[term]
                scores[i] += (
                    idf
                    * f
                    * 2.2
                    / (f + 1.2 * (0.25 + 0.75 * sum(counts.values()) / avg))
                )
    return [i for i, _ in scores.most_common()]


def fusion(*ranks):
    scores = Counter()
    for order in ranks:
        for pos, i in enumerate(order, 1):
            scores[i] += 1 / (20 + pos)
    return [i for i, _ in scores.most_common()]


def serialized(method):
    @wraps(method)
    def call(self, *args, **kwargs):
        with self.lock:
            return method(self, *args, **kwargs)

    return call


class Index:
    def __init__(self, path, encoder):
        self.encoder = encoder
        self.lock = RLock()
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.enable_load_extension(True)
        sqlite_vec.load(self.db)
        self.db.enable_load_extension(False)
        self.db.execute(
            "CREATE VIRTUAL TABLE IF NOT EXISTS vectors USING vec0(embedding float[384])"
        )
        self.db.execute(
            "CREATE TABLE IF NOT EXISTS chunks(id INTEGER PRIMARY KEY, title, url, text, provider)"
        )
        self.rows = {
            i: {"title": t, "url": u, "text": x, "provider": p}
            for i, t, u, x, p in self.db.execute("SELECT * FROM chunks")
        }

    @serialized
    def add(self, items):
        existing = {d["text"] for d in self.rows.values()}
        batch = []
        for d in items:
            if d["text"] not in existing:
                existing.add(d["text"])
                batch.append(d)
        vectors = self.encoder.encode(
            [d["title"][:90] + " " + d["text"] for d in batch]
        )
        with self.db:
            for d, v in zip(batch, vectors, strict=True):
                i = self.db.execute(
                    "INSERT INTO chunks(title,url,text,provider) VALUES(?,?,?,?)",
                    (d["title"], d["url"], d["text"], d["provider"]),
                ).lastrowid
                self.db.execute(
                    "INSERT INTO vectors(rowid,embedding) VALUES(?,?)", (i, v.tobytes())
                )
                self.rows[i] = d

    @serialized
    def rank(self, query, limit=8, mode="hybrid", diverse=True):
        if not self.rows:
            return []
        vector = self.encoder.encode([query], query=True)[0]
        hits = self.db.execute(
            "SELECT rowid,distance FROM vectors WHERE embedding MATCH ? AND k=? ORDER BY distance",
            (vector.tobytes(), min(40, len(self.rows))),
        ).fetchall()
        dense = [i for i, _ in hits]
        lexical = bm25(query, self.rows)
        ranks = {"dense": dense, "lexical": lexical, "hybrid": fusion(dense, lexical)}
        ranked, hosts, urls = [], Counter(), set()
        for i in ranks[mode]:
            d = self.rows[i]
            host = urlsplit(d["url"]).hostname
            if diverse and (d["url"] in urls or hosts[host] >= 2):
                continue
            hosts[host] += 1
            urls.add(d["url"])
            ranked.append(
                dict(
                    **d,
                    dense=dense.index(i) + 1 if i in dense else None,
                    lexical=lexical.index(i) + 1 if i in lexical else None,
                )
            )
            if len(ranked) >= limit:
                break
        return ranked

    @serialized
    def close(self):
        self.db.close()
