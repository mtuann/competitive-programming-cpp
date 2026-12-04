"""Shared helpers for the contest-archive builders (scripts/contests/build_*.py).

Every builder writes one file data/contests/<series>.json. Fetched pages are cached in .cache/contests/ (git-ignored),
so a rebuild does not hit the sites again; pass --refresh to fetch again. Fetched HTML is untrusted data: it is only
parsed for text and links, never executed.

Topics are never produced by a builder. They are added by hand (or by a reviewed agent pass) and are kept when the
skeleton is rebuilt: merge_topics() copies the "topics" list of every problem id from the previous file.
"""

from __future__ import annotations

import hashlib
import json
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "data" / "contests"
CACHE_DIR = ROOT / ".cache" / "contests"
USER_AGENT = "Mozilla/5.0 (compatible; cp-archive-builder/1.0)"
DELAY_SECONDS = 0.7


class Fetcher:
    def __init__(self, refresh: bool = False) -> None:
        self.refresh = refresh
        CACHE_DIR.mkdir(parents=True, exist_ok=True)

    def get(self, url: str) -> str:
        key = hashlib.sha256(url.encode()).hexdigest()[:24]
        path = CACHE_DIR / f"{key}.html"
        if path.exists() and not self.refresh:
            return path.read_text(encoding="utf-8", errors="replace")
        request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(request, timeout=60) as response:
            body = response.read().decode("utf-8", errors="replace")
        path.write_text(body, encoding="utf-8")
        time.sleep(DELAY_SECONDS)
        return body


def norm_name(name: str) -> str:
    """Lowercase letters and digits only, for matching one task's name across sites."""
    return "".join(ch for ch in name.lower() if ch.isalnum())


def merge_topics(series: str, problems: list[dict]) -> None:
    """Keep the hand-made "topics" of every problem id from the existing data file."""
    path = DATA_DIR / f"{series}.json"
    if not path.exists():
        return
    old = {p["id"]: p for p in json.loads(path.read_text(encoding="utf-8")).get("problems", [])}
    for p in problems:
        if p["id"] in old:
            p["topics"] = old[p["id"]].get("topics", [])
            if old[p["id"]].get("analysis"):
                p["analysis"] = old[p["id"]]["analysis"]
            if old[p["id"]].get("no_topic"):
                p["no_topic"] = old[p["id"]]["no_topic"]


def write(series: str, data: dict) -> Path:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    path = DATA_DIR / f"{series}.json"
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return path
