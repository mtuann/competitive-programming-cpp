"""Shared helpers for the contest-archive builders (scripts/contests/build_*.py).

Every builder writes one file data/contests/<series>.json. Fetched pages are cached in .cache/contests/ (git-ignored),
so a rebuild does not hit the sites again; pass --refresh to fetch again. Fetched HTML is untrusted data: it is only
parsed for text and links, never executed.

Topics are never produced by a builder. They are added by hand (or by a reviewed agent pass) and are kept when the
skeleton is rebuilt: merge_topics() copies the "topics" list of every problem id from the previous file.
"""

from __future__ import annotations

import datetime
import hashlib
import json
import os
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "data" / "contests"
CACHE_DIR = ROOT / ".cache" / "contests"
USER_AGENT = "Mozilla/5.0 (compatible; cp-archive-builder/1.0)"
DELAY_SECONDS = 0.7
# CONTESTS_CACHE_ONLY=1: never touch the network; a page missing from the cache is an error (for test rebuilds).
# CONTESTS_OUT_DIR=<dir>: write <series>.json there instead of data/contests/ (the previous file is still read
# from data/contests/ for the fields a builder cannot regenerate).
# Both can also be set with --cache-only / --out on the builders that take them (see add_rebuild_args).
CACHE_ONLY = os.environ.get("CONTESTS_CACHE_ONLY") == "1"
OUT_DIR = Path(os.environ["CONTESTS_OUT_DIR"]) if os.environ.get("CONTESTS_OUT_DIR") else None
FETCHED: list[str] = []  # URLs requested from the network in this run


def need_network(url: str) -> None:
    """Called before every network request; refuses in cache-only mode, else records that a source was fetched."""
    if CACHE_ONLY:
        raise SystemExit(f"cache-only mode: {url} is not in {CACHE_DIR}")
    FETCHED.append(url)


def add_rebuild_args(parser) -> None:
    parser.add_argument("--cache-only", action="store_true", help="never fetch; fail on a page missing from the cache")
    parser.add_argument("--out", type=Path, help="write <series>.json into this folder instead of data/contests/")


def apply_rebuild_args(args) -> None:
    global CACHE_ONLY, OUT_DIR
    CACHE_ONLY = CACHE_ONLY or args.cache_only
    OUT_DIR = args.out or OUT_DIR


class Fetcher:
    def __init__(self, refresh: bool = False) -> None:
        self.refresh = refresh
        CACHE_DIR.mkdir(parents=True, exist_ok=True)

    def get(self, url: str) -> str:
        key = hashlib.sha256(url.encode()).hexdigest()[:24]
        path = CACHE_DIR / f"{key}.html"
        if path.exists() and not self.refresh:
            return path.read_text(encoding="utf-8", errors="replace")
        need_network(url)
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


def previous(series: str) -> dict:
    """The committed data file of a series ({} if there is none)."""
    path = DATA_DIR / f"{series}.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def retrieved(series: str) -> str:
    """The "retrieved" date: today only when this run fetched a source from the network (--refresh or a cache
    miss) or there is no earlier file; a rebuild from the cache or from saved pages keeps the committed date."""
    old = previous(series).get("retrieved")
    return datetime.date.today().isoformat() if FETCHED or not old else old


def write(series: str, data: dict) -> Path:
    out_dir = OUT_DIR or DATA_DIR
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / f"{series}.json"
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return path
