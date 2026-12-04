#!/usr/bin/env python3
"""Build data/contests/ioi.json: the IOI contest tasks of the chosen years, one row per task.

Sources (all public, fetched politely and cached in .cache/contests/):
- https://stats.ioinformatics.org/tasks/              year, day, task number, name, average score, full solutions
- https://ioinformatics.org/page/contests/10          the page id of every IOI year
- https://ioinformatics.org/page/ioi-YYYY/<id>         official statements, solutions and test data of that year
- https://oj.uz/problems/source/ioiYYYYdayN            the oj.uz judge page of every task (matched by name)
- https://ioi.contest.codeforces.com/group/32KGsXgiKA/contests   official virtual contests, one per day

Usage: python3 scripts/contests/build_ioi.py [--first 2010] [--last 2026] [--refresh]
Topics are not produced here; existing ones are kept (see common.merge_topics).
"""

from __future__ import annotations

import argparse
import html
import re
import sys

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from common import Fetcher, add_rebuild_args, apply_rebuild_args, merge_topics, norm_name, retrieved, write  # noqa: E402

STATS = "https://stats.ioinformatics.org/tasks/"
CONTESTS = "https://ioinformatics.org/page/contests/10"
SITE = "https://ioinformatics.org"
OJ = "https://oj.uz"
# (year, task number) -> statement file, where the file number is not the task number.
STATEMENT_FILE = {(2015, 4): "/files/ioi2015problem6.pdf", (2015, 6): "/files/ioi2015problem4.pdf"}
CF_GROUP = "https://ioi.contest.codeforces.com/group/32KGsXgiKA/contests"


def text(fragment: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def parse_stats(page: str) -> list[dict]:
    """Rows of the stats table. Year and day cells use rowspan, so they carry over to the following rows."""
    rows = []
    year = day = None
    for tr in re.findall(r"<tr>(.*?)</tr>", page, re.S):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)
        if not cells:
            continue
        m = re.search(r'href="olympiads/(\d{4})"', tr)
        if m:
            year = int(m.group(1))
            cells = cells[1:]
        if len(cells) == 8:
            day = int(text(cells[0]))
            cells = cells[1:]
        if len(cells) != 7 or year is None:
            continue
        link = re.search(r'href="tasks/(\d{4})/([^"]+)"', cells[1])
        rows.append(
            {
                "year": year,
                "day": day,
                "number": int(text(cells[0])),
                "name": text(cells[1]),
                "slug": link.group(2) if link else None,
                "max": float(text(cells[2]) or 0),
                "avg": float(text(cells[3]) or 0),
                "full": int(text(cells[5]) or 0),
                "full_rel": float(text(cells[6]).rstrip("%") or 0),
            }
        )
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--first", type=int, default=2010)
    parser.add_argument("--last", type=int, default=2026)
    parser.add_argument("--refresh", action="store_true")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)

    stats = [r for r in parse_stats(fetch.get(STATS)) if args.first <= r["year"] <= args.last]
    year_pages = {int(y): pid for y, pid in re.findall(r'/page/ioi-(\d{4})/(\d+)"', fetch.get(CONTESTS))}

    cf_days: dict[tuple[int, int], str] = {}
    for cid, name in re.findall(r'data-contestId="(\d+)"[^>]*>\s*<td>\s*([^<]+?)\s*<br', fetch.get(CF_GROUP)):
        m = re.fullmatch(r"IOI (\d{4}) day (\d)", name.strip())
        if m:
            cf_days[(int(m.group(1)), int(m.group(2)))] = f"https://ioi.contest.codeforces.com/group/32KGsXgiKA/contest/{cid}"

    editions, problems, warnings = [], [], []
    for year in sorted({r["year"] for r in stats}, reverse=True):
        rows = [r for r in stats if r["year"] == year]
        official = f"{SITE}/page/ioi-{year}/{year_pages[year]}" if year in year_pages else None
        files: set[str] = set()
        if official:
            files = set(re.findall(r'href="(?:https://ioinformatics\.org)?(/files/[^"]+)"', fetch.get(official)))
        solutions = next((SITE + f for f in sorted(files) if re.fullmatch(rf"/files/ioi{year}solutions\.(pdf|zip)", f)), None)
        tests = next((SITE + f for f in sorted(files) if re.fullmatch(rf"/files/ioi{year}tests\.zip", f)), None)

        rounds = []
        for day in sorted({r["day"] for r in rows}):
            oj_page = f"{OJ}/problems/source/ioi{year}day{day}"
            try:
                oj = re.findall(r'href="/problem/view/([^"]+)"[^>]*>([^<]*)<', fetch.get(oj_page))
            except Exception as exc:  # noqa: BLE001 - a missing day page only loses judge links
                warnings.append(f"{year} day {day}: oj.uz page failed ({exc})")
                oj, oj_page = [], None
            oj_by_name = {norm_name(html.unescape(n)): code for code, n in oj}
            rounds.append(
                {
                    "id": f"d{day}",
                    "label": f"Day {day}",
                    "links": {k: v for k, v in {"judge": oj_page if oj else None, "virtual": cf_days.get((year, day))}.items() if v},
                }
            )
            for r in sorted((r for r in rows if r["day"] == day), key=lambda r: r["number"]):
                key = norm_name(r["name"])
                code = oj_by_name.get(key)
                if code is None:  # e.g. "Paint by Number" / "Paint By Numbers", "Elephants" / "Dancing Elephants"
                    loose = [c for n, c in oj_by_name.items() if key in n or n in key]
                    code = loose[0] if len(loose) == 1 else None
                if code is None and oj:
                    warnings.append(f"{year} day {day} task {r['number']} {r['name']!r}: no oj.uz match by name")
                # The site numbers a few statement files differently from the task order (checked by reading the PDFs).
                statement = STATEMENT_FILE.get((year, r["number"]), f"/files/ioi{year}problem{r['number']}.pdf")
                links = {
                    "judge": f"{OJ}/problem/view/{code}" if code else None,
                    "statement": SITE + statement if statement in files else None,
                    "stats": f"https://stats.ioinformatics.org/tasks/{year}/{r['slug']}" if r["slug"] else None,
                }
                problems.append(
                    {
                        "id": f"ioi-{year}-{r['number']}",
                        "year": year,
                        "round": f"d{day}",
                        "number": r["number"],
                        "name": r["name"],
                        "links": {k: v for k, v in links.items() if v},
                        "mirrors": [{"judge": "oj.uz", "code": code}] if code else [],
                        "difficulty": {"avg": r["avg"], "max": r["max"], "full": r["full"], "full_rel": r["full_rel"]},
                        "topics": [],
                    }
                )
        editions.append(
            {
                "year": year,
                "label": f"IOI {year}",
                "links": {k: v for k, v in {"official": official, "solutions": solutions, "tests": tests}.items() if v},
                "rounds": rounds,
            }
        )

    merge_topics("ioi", problems)
    data = {
        "series": "ioi",
        "name": "International Olympiad in Informatics",
        "short": "IOI",
        "retrieved": retrieved("ioi"),
        "note": "Built by scripts/contests/build_ioi.py from the IOI statistics site, the official IOI year pages, oj.uz and the official IOI Codeforces group. Practice (day 0) tasks are not included. Topics are added by hand from the official solutions; see the contest-archive rules on the page.",
        "sources": {"stats": STATS, "official": CONTESTS, "judge": f"{OJ}/problems/source/ioi", "virtual": CF_GROUP},
        "difficulty": "ioi-average",
        "first": min(e["year"] for e in editions),
        "last": max(e["year"] for e in editions),
        "editions": editions,
        "problems": problems,
    }
    path = write("ioi", data)
    print(f"wrote {path.relative_to(path.parents[2])}: {len(editions)} years, {len(problems)} tasks")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
