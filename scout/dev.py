"""Local-only same-origin frontend and API."""

from pathlib import Path

from fastapi.staticfiles import StaticFiles
from server import app

app.mount(
    "/",
    StaticFiles(directory=Path(__file__).resolve().parents[1] / "public", html=True),
    name="static",
)
