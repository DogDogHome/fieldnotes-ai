"""Fetch data files only. Pin the model revision and verify both artifacts."""

import hashlib
import os
from pathlib import Path

import httpx

BASE = "https://huggingface.co/Xenova/multilingual-e5-small/resolve/761b726dd34fb83930e26aab4e9ac3899aa1fa78/"
FILES = {
    "tokenizer.json": "0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39",
    "onnx/model_quantized.onnx": "f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193",
}

if __name__ == "__main__":
    root = Path(os.getenv("MODEL_DIR", "model"))
    root.mkdir(parents=True, exist_ok=True)
    for name, sha in FILES.items():
        dest = root / Path(name).name
        if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest() == sha:
            continue
        response = httpx.get(BASE + name, follow_redirects=True, timeout=120)
        response.raise_for_status()
        if hashlib.sha256(response.content).hexdigest() != sha:
            raise ValueError(f"Unexpected hash for {name}")
        dest.write_bytes(response.content)
