#!/usr/bin/env python3
"""Build data/contests/vnoi-cup.json: the VNOI Cup tasks (qualification rounds and Final) on VNOJ, 2022-2026.

VNOJ (oj.vnoi.info) blocks automated access, so this builder never fetches it. It reads the contest pages that the
teacher saved by hand into one folder (default ~/Downloads/VNOJ, or --saved DIR):

- "VNOI CUP YYYY - Vòng loại thứ nhất|hai|ba - VNOJ_ VNOI Online Judge.html"
                                    the official qualification rounds 2022-2025 (vnoicupYY_rN): start, length, and the
                                    task table (code, title, points, editorial flag)
- "[Official] VNOI CUP 2026 - Vòng loại thứ ... .html"
                                    the official qualification rounds of 2026 (the unofficial copies are left out)
- "[Mirror] VNOI Cup YYYY - Final - ... .html"
                                    the Final as a mirror contest (vnoicupYY_final_mirror): VNOJ has no other copy of
                                    the Final. A page saved while the contest view was open lists the statements
                                    instead of the table (2025); then title, points and code come from each statement.

Saved pages are untrusted data: they are only read as text with regular expressions, never executed. Run with
`python3 -I` so nothing is imported from the current folder:

    python3 -I scripts/contests/build_vnoi_cup.py [--saved ~/Downloads/VNOJ]

Only task data is kept (code, title, points, the editorial flag, start and length of the contest). Rankings,
comments and contestant names on the saved pages are never read into the data.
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

SERIES = "vnoi-cup"
VNOJ = "https://oj.vnoi.info"
ROUND_WORDS = {"nhất": 1, "hai": 2, "ba": 3}
MONTHS = {m: i for i, m in enumerate(["January", "February", "March", "April", "May", "June", "July", "August",
                                         "September", "October", "November", "December"], 1)}

# Official solutions published by the organizer outside VNOJ (linked from the announcement of the 2023 Final mirror).
EDITION_SOLUTIONS = {2023: "https://vnoi-admin.github.io/vnoi-cup/2023/final/editorial-en.pdf"}

# English glosses of the titles that VNOJ shows in Vietnamese (written for this site, not official titles).
GLOSS = {
    "vnoicup22_r3_e": "Forbidden Eight",
    "vnoicup22_final_d": "Number-Making Game",
}

NOTE = (
    "Built by scripts/contests/build_vnoi_cup.py from VNOJ contest pages saved by hand (VNOJ blocks scripts): the "
    "official qualification rounds and the Final mirror of every year. VNOJ has the Final only as a mirror contest "
    "(vnoicupYY_final_mirror), so the Final's tasks link there; the tasks are the same as the onsite Final. Every task "
    "links to its VNOJ page, where it can be submitted; statements are in English and Vietnamese. Letters follow the "
    "VNOJ codes (vnoicup24_r1_a is A). The points column shows each task's points in the contest, set by the "
    "organizer (higher = harder); points are not comparable across rounds. The solution links are the editorial pages "
    "on VNOJ, where VNOJ shows one; the teacher checked them by hand: they give code only or nothing. The 2023 Final also has the "
    "organizer's editorial (PDF), published on VNOI's GitHub. Round start and length are those of the linked VNOJ "
    "contest; for the Final it is the mirror, which may differ from the onsite contest."
)


def text(fragment: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fragment))).strip()


def read(path: Path) -> str:
    return re.sub(r"(?s)<(script|style).*?</\1>", "", path.read_text(encoding="utf-8", errors="replace"))


def start_of(page_text: str) -> tuple[str | None, str | None]:
    """("2024-06-02T20:00+07:00", "03:20") from "03:20 long starting on June 2, 2024, 20:00 +07"."""
    m = re.search(r"(\d\d:\d\d) long starting on (\w+)\.? (\d+), (\d{4}), (\d+):(\d\d) \+07", page_text)
    if not m:
        return None, None
    length, month, day, year, hour, minute = m.groups()
    month_no = MONTHS.get(month) or next((v for k, v in MONTHS.items() if k.startswith(month)), None)
    if not month_no:
        return None, length
    return f"{year}-{month_no:02d}-{int(day):02d}T{int(hour):02d}:{minute}+07:00", length


def parse_table(page: str) -> list[dict]:
    """Tasks of a contest page's problem table, in order: code, title, points, editorial flag."""
    m = re.search(r'<table class="table striped">(.*?)</table>', page, re.S)
    if not m or "Points" not in m.group(1):
        return []
    rows = []
    for tr in re.findall(r"<tr>(.*?)</tr>", m.group(1), re.S):
        a = re.search(r'href="(?:https://oj\.vnoi\.info)?/problem/([a-z0-9_]+)"[^>]*>(.*?)</a>', tr, re.S)
        tds = re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)
        if not a or len(tds) < 6:
            continue
        rows.append({"code": a.group(1), "title": text(a.group(2)), "points": text(tds[5]), "editorial": "/editorial" in tr})
    return rows


def parse_statements(page: str) -> list[dict]:
    """Tasks of a contest page saved in the contest view (all statements on one page): code, title, points."""
    rows = []
    for block in page.split('<div class="problem_container">')[1:]:
        h = re.search(r'<h2[^>]*>\s*<a href="(?:https://oj\.vnoi\.info)?/problem/([a-z0-9_]+)">(.*?)</a>', block, re.S)
        pts = re.search(r"Points:\s*(?:</[^>]+>\s*)*(\d+)", text(block))
        if h:
            rows.append({"code": h.group(1), "title": text(h.group(2)), "points": pts.group(1) if pts else "", "editorial": None})
    return rows


def saved_pages(folder: Path) -> list[tuple[int, str, Path]]:
    """(year, round id, path) of every saved official qualification round and Final mirror."""
    out = []
    for path in sorted(folder.iterdir()):
        name = unicodedata.normalize("NFC", path.name)
        if not name.endswith("VNOJ_ VNOI Online Judge.html"):
            continue
        if m := re.match(r"(?:\[Official\] )?VNOI CUP (\d{4}) - Vòng loại thứ (nhất|hai|ba) - ", name):
            out.append((int(m.group(1)), f"r{ROUND_WORDS[m.group(2)]}", path))
        elif m := re.match(r"\[Mirror\] VNOI Cup (\d{4}) - Final - ", name):
            out.append((int(m.group(1)), "final", path))
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--saved", type=Path, default=Path.home() / "Downloads" / "VNOJ", help="folder with the saved pages")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    saved: Path = args.saved.expanduser()

    pages = saved_pages(saved)
    if not pages:
        sys.exit(f"no saved VNOI Cup pages in {saved}")
    warnings: list[str] = []
    rounds_by_year: dict[int, dict[str, dict]] = {}
    problems: list[dict] = []
    for year, rid, path in pages:
        page = read(path)
        contest = f"vnoicup{year % 100:02d}_{rid}" + ("_mirror" if rid == "final" else "")
        if f"/contest/{contest}" not in page:
            warnings.append(f"{path.name}: does not link its own contest {contest}")
        start, length = start_of(text(page))
        rows = parse_table(page) or parse_statements(page)
        if not rows:
            warnings.append(f"{path.name}: no tasks found")
        label = "Final" if rid == "final" else f"Round {rid[1:]}"
        rnd = {"id": rid, "label": label, "links": {"judge": f"{VNOJ}/contest/{contest}"}}
        if start:
            rnd["vnoj_start"] = start
        if length:
            rnd["length"] = length
        if rid == "final":
            rnd["mirror"] = True
        rounds_by_year.setdefault(year, {})[rid] = rnd
        prefix = f"vnoicup{year % 100:02d}_{rid}_"
        for i, row in enumerate(rows, 1):
            code = row["code"]
            if not code.startswith(prefix):
                warnings.append(f"{contest}: task code {code} does not start with {prefix}")
            letter = code[len(prefix):].upper() if code.startswith(prefix) else str(i)
            links = {"judge": f"{VNOJ}/problem/{code}"}
            if row["editorial"]:
                links["solution"] = f"{VNOJ}/problem/{code}/editorial"
            p = {
                "id": f"{SERIES}-{year}-{rid}-{letter.lower()}",
                "year": year,
                "round": rid,
                "number": i,
                "letter": letter,
                "name": row["title"],
                "links": links,
                "mirrors": [{"judge": "VNOJ", "code": code}],
                "vnoj": {"code": code, "editorial": row["editorial"]},
                "topics": [],
            }
            if code in GLOSS:
                p["gloss"] = GLOSS[code]
            if row["points"].isdigit():
                # The archive's optional difficulty column (difficulty "contest-points"): the contest's own points.
                p["difficulty"] = {"points": int(row["points"])}
            problems.append(p)

    order = {"r1": 1, "r2": 2, "r3": 3, "final": 9}
    editions = []
    for year in sorted(rounds_by_year, reverse=True):
        rounds = sorted(rounds_by_year[year].values(), key=lambda r: order[r["id"]])
        ids = [r["id"] for r in rounds]
        if "final" not in ids:
            warnings.append(f"{year}: no Final page saved")
        if [i for i in ids if i != "final"] != [f"r{k}" for k in range(1, len(ids))]:
            warnings.append(f"{year}: qualification rounds {ids} have a gap")
        ed = {"year": year, "label": f"VNOI Cup {year}", "links": {}, "rounds": rounds}
        if year in EDITION_SOLUTIONS:
            ed["links"]["solutions"] = EDITION_SOLUTIONS[year]
        editions.append(ed)
    problems.sort(key=lambda p: (-p["year"], order[p["round"]], p["number"]))

    # Keep topics and hand-written no_topic reasons; a task that got topics loses its no_topic reason.
    old_path = DATA_DIR / f"{SERIES}.json"
    old = {p["id"]: p for p in json.loads(old_path.read_text(encoding="utf-8"))["problems"]} if old_path.exists() else {}
    merge_topics(SERIES, problems)
    for p in problems:
        if p["topics"]:
            p.pop("no_topic", None)
            continue
        reason = old.get(p["id"], {}).get("no_topic")
        if not reason:
            ed = p["vnoj"]["editorial"]
            if ed is None:
                reason = "editorial unknown: the saved page is the contest view; no editorial found on Codeforces or VNOI's GitHub"
            elif ed:
                reason = "the VNOJ editorial page gives code only or nothing, no technique named (checked by the teacher); no other named source yet"
            else:
                reason = "no editorial on VNOJ and no other named source yet"
        p["no_topic"] = reason

    years = sorted(rounds_by_year)
    data = {
        "series": SERIES,
        "name": "VNOI Cup",
        "short": "VNOI Cup",
        "lang": "en",
        "retrieved": retrieved(SERIES),
        "note": NOTE,
        "sources": {"judge": f"{VNOJ}/contests/", "solutions": "https://github.com/VNOI-Admin/vnoi-cup"},
        "difficulty": "contest-points",
        "first": min(years),
        "last": max(years),
        "editions": editions,
        "problems": problems,
    }
    path = write(SERIES, data)
    print(f"wrote {path.relative_to(path.parents[2])}: {len(editions)} years, {sum(len(e['rounds']) for e in editions)} contests, {len(problems)} tasks")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
