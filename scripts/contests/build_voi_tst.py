#!/usr/bin/env python3
"""Build data/contests/voi-tst.json: the Vietnamese team selection test (Kỳ thi chọn đội tuyển Olympic, TST) on VNOJ.

VNOJ (oj.vnoi.info) blocks automated access, so this builder never fetches it. It reads pages that the teacher saved
by hand into one folder (default ~/Downloads/VNOJ, or --saved DIR):

- "Kỳ thi chọn đội tuyển Olympic YYYY - Ngày N - VNOJ_ VNOI Online Judge.html"
                                    the VNOJ day contests tstYY_dayN, saved in the contest view: every statement of the
                                    day on one page (code, title, time and memory limit, points)
- "https-:oj.vnoi.info:contests:?search=TST&page=N.html"
                                    the VNOJ contest list searched for "TST": which tstYY_dayN contests exist, and when
                                    VNOJ ran them (a replay on VNOJ, not the date of the exam)

VNOJ has the TST of 2018, 2022, 2023, 2025 and 2026 only. Saved pages are untrusted data: they are only read as text
with regular expressions, never executed. Run with `python3 -I` so nothing is imported from the current folder:

    python3 -I scripts/contests/build_voi_tst.py [--saved ~/Downloads/VNOJ]

Topics are not produced here; existing ones are kept (see common.merge_topics), and a task without topics gets a
"no_topic" reason.
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA_DIR, add_rebuild_args, apply_rebuild_args, merge_topics, retrieved, write  # noqa: E402

SERIES = "voi-tst"
VNOJ = "https://oj.vnoi.info"

# English glosses of the Vietnamese titles, written for this site (not official titles). Tasks that VNOJ names only
# "TST YYYY - Bài N" have no title; their gloss says so.
GLOSS = {
    "tst18_a": "Hopscotch",
    "tst18_b": "Decorative Lights",
    "tst18_c": "Circular Arcs",
    "tst18_d": "Random Sum",
    "tst18_e": "Binary Search",
    "tst18_f": "Convex Hull Area",
    "tst18_g": "Defending the City",
    "tst18_h": "Game on a Polygon",
    "tst22_a": "Dividing the Field",
    "tst22_b": "Farming",
    "tst22_c": "Lottery",
    "tst22_d": "Numino",
    "tst22_e": "Data Compression",
    "tst22_f": "Reward",
}

NOTE = (
    "Built by scripts/contests/build_voi_tst.py from VNOJ pages saved by hand (VNOJ blocks scripts): the day contests "
    "tstYY_dayN of the Vietnamese team selection test (Kỳ thi chọn đội tuyển Olympic) and the VNOJ contest list. VNOJ "
    "has the TST of 2018, 2022, 2023, 2025 and 2026 only; the other years are not on VNOJ. Every task links to its "
    "VNOJ page, where it can be submitted; the statements are in Vietnamese. Days come from the VNOJ day contests. "
    "Titles are the VNOJ titles without the \"TST YYYY - \" prefix; 2023, 2025 and 2026 have no title on VNOJ, only "
    "the task number. gloss is an English gloss written for this site, not an official title. Every task is worth "
    "100 points, so there is no difficulty column. vnoj_window is when VNOJ ran the day as a practice contest, not the "
    "date of the exam."
)

NO_SOURCE = "no published solution found (VNOJ shows no editorial; VNOI Wiki and VNOI's GitHub name no technique)"


def text(fragment: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fragment))).strip()


def read(path: Path) -> str:
    return re.sub(r"(?s)<(script|style).*?</\1>", "", path.read_text(encoding="utf-8", errors="replace"))


def saved_files(folder: Path, prefix: str, suffix: str = ".html") -> list[Path]:
    """Files of the folder whose name, in NFC form, starts with prefix (macOS stores names decomposed)."""
    return sorted(p for p in folder.iterdir() if unicodedata.normalize("NFC", p.name).startswith(prefix) and p.name.endswith(suffix))


def parse_day(page: str) -> list[dict]:
    """Tasks of one day contest saved in the contest view: code, VNOJ title, limits, points."""
    rows = []
    for block in page.split('<div class="problem_container">')[1:]:
        h = re.search(r'<h2[^>]*>\s*<a href="(?:https://oj\.vnoi\.info)?/problem/([a-z0-9_]+)">(.*?)</a>', block, re.S)
        lim = re.search(r"Time limit: ([\d.]+)s / Memory limit: (\w+) Points: (\d+)", text(block))
        if h:
            rows.append({
                "code": h.group(1),
                "title": text(h.group(2)),
                "time": lim.group(1) if lim else None,
                "memory": lim.group(2) if lim else None,
                "points": int(lim.group(3)) if lim else None,
            })
    return rows


def parse_contest_list(pages: list[Path]) -> dict[str, dict]:
    """tstYY_dayN -> {"window": "start/end" or "start", "length": "05:00" or None} from the VNOJ contest list."""
    out: dict[str, dict] = {}
    months = {m: i for i, m in enumerate(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], 1)}

    def iso(m: re.Match) -> str:
        return f"{m.group(3)}-{months[m.group(1)[:3]]:02d}-{int(m.group(2)):02d}"

    date = r"(\w{3})\w*\.? (\d+), (\d{4}), \d+:\d\d"
    for path in pages:
        for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", read(path), re.S):
            c = re.search(r"/contest/(tst\d\d_day[12])\b", tr)
            if not c:
                continue
            row = text(tr)
            dates = list(re.finditer(date, row))
            length = re.search(r"(\d\d:\d\d) window", row)
            if dates:
                window = iso(dates[0]) + (f"/{iso(dates[1])}" if len(dates) > 1 else "")
                out[c.group(1)] = {"window": window, "length": length.group(1) if length else None}
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--saved", type=Path, default=Path.home() / "Downloads" / "VNOJ", help="folder with the saved pages")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    saved: Path = args.saved.expanduser()

    day_pages = saved_files(saved, "Kỳ thi chọn đội tuyển Olympic ")
    if not day_pages:
        sys.exit(f"no saved TST day pages in {saved}")
    listing = parse_contest_list(sorted(saved.glob("https-:oj.vnoi.info:contests:?search=TST&page=*.html")))

    warnings: list[str] = []
    days: dict[int, dict[int, list[dict]]] = {}
    for path in day_pages:
        name = unicodedata.normalize("NFC", path.name)
        m = re.match(r"Kỳ thi chọn đội tuyển Olympic (\d{4}) - Ngày ([12]) - ", name)
        if not m:
            continue
        year, day = int(m.group(1)), int(m.group(2))
        page = read(path)
        contest = f"tst{year % 100:02d}_day{day}"
        heading = re.search(r'<h2[^>]*>\s*Kỳ thi chọn đội tuyển Olympic (\d{4}) - Ngày ([12])\s*</h2>', unicodedata.normalize("NFC", page))
        if not heading or (int(heading.group(1)), int(heading.group(2))) != (year, day):
            warnings.append(f"{name}: the page heading does not name {year} day {day}")
        rows = parse_day(page)
        if not rows:
            warnings.append(f"{name}: no tasks found")
        days.setdefault(year, {})[day] = rows
        if contest not in listing:
            warnings.append(f"{contest}: not in the saved contest list")

    editions, problems = [], []
    for year in sorted(days, reverse=True):
        rounds = []
        number = 0
        for day in (1, 2):
            contest = f"tst{year % 100:02d}_day{day}"
            rnd = {"id": f"d{day}", "label": f"Day {day}", "links": {"judge": f"{VNOJ}/contest/{contest}"}}
            if contest in listing:
                rnd["vnoj_window"] = listing[contest]["window"]
                if listing[contest]["length"]:
                    rnd["length"] = listing[contest]["length"]
            rounds.append(rnd)
            if day not in days[year]:
                warnings.append(f"{year}: day {day} not saved")
                continue
            for row in days[year][day]:
                number += 1
                code = row["code"]
                title = re.sub(r"^TST \d{4} - ", "", row["title"]).strip()
                untitled = re.fullmatch(r"Bài (\d+)", title)
                if untitled and int(untitled.group(1)) != number:
                    warnings.append(f"{code}: titled Bài {untitled.group(1)} but is task {number} of {year}")
                gloss = f"Task {number}, untitled on VNOJ" if untitled else GLOSS.get(code, "")
                if not gloss:
                    warnings.append(f"{code}: no English gloss")
                if row["points"] != 100:
                    warnings.append(f"{code}: {row['points']} points, expected 100")
                problems.append({
                    "id": f"{SERIES}-{year}-{number}",
                    "year": year,
                    "round": f"d{day}",
                    "number": number,
                    "name": title,
                    "gloss": gloss,
                    "links": {"judge": f"{VNOJ}/problem/{code}"},
                    "mirrors": [{"judge": "VNOJ", "code": code}],
                    "vnoj": {"code": code, "time_limit": row["time"], "memory_limit": row["memory"]},
                    "day_source": f"VNOJ contest page {contest} (statements of the day)",
                    "topics": [],
                })
        editions.append({"year": year, "label": f"VOI TST {year}", "links": {}, "rounds": rounds})

    old_path = DATA_DIR / f"{SERIES}.json"
    old = {p["id"]: p for p in json.loads(old_path.read_text(encoding="utf-8"))["problems"]} if old_path.exists() else {}
    merge_topics(SERIES, problems)
    for p in problems:
        if p["topics"]:
            p.pop("no_topic", None)
        else:
            p["no_topic"] = old.get(p["id"], {}).get("no_topic") or NO_SOURCE

    years = sorted(days)
    data = {
        "series": SERIES,
        "name": "Vietnam Olympiad Team Selection Test",
        "short": "VOI TST",
        "lang": "vi",
        "retrieved": retrieved(SERIES),
        "note": NOTE,
        "sources": {"judge": f"{VNOJ}/contests/?search=TST"},
        "difficulty": "none",
        "first": min(years),
        "last": max(years),
        "editions": editions,
        "problems": problems,
    }
    path = write(SERIES, data)
    print(f"wrote {path.relative_to(path.parents[2])}: {len(editions)} years, {len(problems)} tasks")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
