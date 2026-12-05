#!/usr/bin/env python3
"""Build data/contests/egoi.json: the European Girls' Olympiad in Informatics (EGOI), 2021-2026, one row per task.

EGOI has two contest days of four tasks each year (and a practice session, which is left out: its tasks are not on the
official statistics site).

Sources (all public, fetched politely and cached in .cache/contests/):
- https://stats.egoi.org/tasks/                the official statistics site: every contest task by year and day, with
                                              the maximum and average score and the number of full scores
- https://stats.egoi.org/tasks/<slug>/         one task: statements in every language (the English PDF is linked), the
                                              official solution (a PDF; for 2022 a ZIP with the jury code and, for five
                                              tasks, a written solution; for 2021 also a video) and the test data
- https://stats.egoi.org/editions/<year>/      one edition: the host's own website
- https://oj.uz/problems/source/egoi<year>day<d>   oj.uz, where the 2022-2026 tasks can be submitted; each task page is
                                              fetched and its title checked against the official one
- https://eolymp.com/en/contests?series=egoi  Eolymp's mirror contests of every EGOI day (virtual participation)
- CF_GYM and QOJ below: judges for the tasks oj.uz lacks, checked on pages saved by hand

Titles: the stats site lists the 2025 and 2026 tasks by their short names (giftboxes), so their titles are taken from
the English statements (TITLES below).

Usage: python3 -I scripts/contests/build_egoi.py [--refresh] [--cache-only] [--out DIR]
Topics are not produced here; existing ones (and no_topic records) are kept (see common.merge_topics).
"""

from __future__ import annotations

import argparse
import html
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import Fetcher, add_rebuild_args, apply_rebuild_args, merge_topics, norm_name, retrieved, write  # noqa: E402

SERIES = "egoi"
STATS = "https://stats.egoi.org"
TASKS = f"{STATS}/tasks/"
OJUZ = "https://oj.uz"
EOLYMP = "https://eolymp.com"

# Titles printed on the English statements of the tasks the stats site lists by short name only.
TITLES = {
    "giftboxes": "Gift Boxes",
    "darkride": "Dark Ride",
    "monstergo": "Monster-Go",
    "windturbines": "Wind Turbines",
    "stringproblem": "A String Problem",
    "currents": "Currents",
    "imo": "IMO",
    "laserstrike": "Laser Strike",
    "ferriswheel": "Ferris Wheel",
    "ovenmasters": "Ovenmasters",
    "biscuits": "Biscuits",
    "census": "Census",
    "wateringplants": "Watering Plants",
    "cakes": "Cakes",
    "foxfamilies": "Fox Families",
    "seatingplan": "Seating Plan",
}

# Hand-checked judges for the tasks oj.uz lacks, from pages saved by hand (Codeforces and QOJ block scripts; read
# 2026-12-04). EGOI 2021 is on Codeforces gym 103148 (Day 1) and 103149 (Day 2), the virtual contest announced with
# the official results (codeforces.com/blog/entry/91922); the gym task lists (A-D) match the official order and names.
# QOJ lists every EGOI task; it is linked only for the two tasks that are on no other judge.
CF_GYM = {
    (2021, 1): (103148, ["Zeros", "Luna Likes Love", "Twin Cookies", "Lanterns"]),
    (2021, 2): (103149, ["Shopping Fever", "Railway", "Angry Cows", "Double Move"]),
}
QOJ = {"gardendecorations": (9185, "Garden Decorations"), "census": (18250, "Census")}

# English statement file suffixes, best first (2022 and 2024-2026 list several English versions).
ENGLISH = ("_en.pdf", "_en_en.pdf")


def text(fragment: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fragment))).strip()


def task_list(page: str) -> list[dict]:
    """Rows of the task table: year, day, slug, name, max, avg, full, full_rel. Year and day cells span rows."""
    rows, year, day = [], None, None
    table = re.search(r"(?s)<table>(.*?)</table>", page).group(1)
    for tr in re.findall(r"(?s)<tr[^>]*>(.*?)</tr>", table):
        cells = re.findall(r"(?s)<td[^>]*>(.*?)</td>", tr)
        link = re.search(r'href="/tasks/([^/"]+)/"', tr)
        if not cells or not link:
            continue
        head = cells[: len(cells) - 4]
        if len(head) == 2:
            year, day = int(text(head[0])), int(text(head[1]))
        elif len(head) == 1:
            day = int(text(head[0]))
        full = re.fullmatch(r"(\d+) \((\d+(?:\.\d+)?)%\)", text(cells[-1]))
        rows.append(
            {
                "year": year,
                "day": day,
                "slug": link.group(1),
                "name": text(cells[-4]),
                "max": float(text(cells[-3])),
                "avg": float(text(cells[-2])),
                "full": int(full.group(1)),
                "full_rel": float(full.group(2)),
            }
        )
    return rows


def task_page(page: str) -> dict:
    """English statement and official solution of one task page."""
    english = re.findall(r'<a href="(/media/task_description/[^"]+)">English[^<]*</a>', page)
    statement = next((h for suffix in ENGLISH for h in english if h.endswith(suffix)), english[0] if english else None)
    solutions = [h for h, t in re.findall(r'<a href="([^"]+)">([^<]*)</a>', page) if t.strip() == "Solutions"]
    solution = next((h for h in solutions if h.endswith(".pdf")), None) or next((h for h in solutions if h.endswith(".zip")), None)
    return {"statement": statement, "solution": solution}


def host_site(page: str) -> str | None:
    """The host's website on an edition overview page (the only outside link besides egoi.org)."""
    return next((h for h in re.findall(r'href="(https?://[^"]+)"', page) if "egoi.org" not in h), None)


def absolute(base: str, href: str) -> str:
    return href if href.startswith("http") else base + href


def ojuz_day(fetch: Fetcher, year: int, day: int, warnings: list[str]) -> list[tuple[str, str]]:
    """(code, title) of the tasks on an oj.uz day page, each checked on its own task page."""
    try:
        page = fetch.get(f"{OJUZ}/problems/source/egoi{year}day{day}")
    except Exception as exc:  # noqa: BLE001 - a missing day only loses judge links
        warnings.append(f"oj.uz egoi{year}day{day}: {exc}")
        return []
    out = []
    for code, title in re.findall(r'href="/problem/view/([A-Za-z0-9_]+)">([^<]*)</a>', page):
        own = fetch.get(f"{OJUZ}/problem/view/{code}")
        h1 = re.search(r"<h1>([^<]*)", own)
        if not h1 or norm_name(text(h1.group(1))) != norm_name(html.unescape(title)):
            warnings.append(f"oj.uz {code}: task page title {h1 and h1.group(1)!r} differs from the list title {title!r}")
            continue
        out.append((code, html.unescape(title).strip()))
    return out


def match_ojuz(slug: str, name: str, tasks: list[tuple[str, str]]) -> str | None:
    """The oj.uz code of a task: same name, or the code's suffix is the stats slug (EGOI23_ppp, EGOI24_infiniterace2)."""
    for code, title in tasks:
        suffix = re.sub(r"\d+$", "", code.split("_", 1)[1]).lower()
        if norm_name(title) == norm_name(name) or suffix == slug:
            return code
    return None


def eolymp_contests(fetch: Fetcher) -> dict[tuple[int, int], str]:
    """(year, day) -> Eolymp mirror contest of that EGOI day."""
    page = fetch.get(f"{EOLYMP}/en/contests?series=egoi")
    out = {}
    for href, label in re.findall(r'<a[^>]*href="(/contests/[a-z0-9]{20,})"[^>]*>(.*?)</a>', page, re.S):
        m = re.fullmatch(r"EGOI (\d{4}), Day (\d)", text(label))
        if m:
            out[(int(m.group(1)), int(m.group(2)))] = f"{EOLYMP}/en{href}"
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refresh", action="store_true")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)

    rows = task_list(fetch.get(TASKS))
    years = sorted({r["year"] for r in rows}, reverse=True)
    eolymp = eolymp_contests(fetch)
    problems, editions, warnings = [], [], []
    for year in years:
        days = sorted({r["day"] for r in rows if r["year"] == year})
        rounds = []
        for day in days:
            oj = ojuz_day(fetch, year, day, warnings) if year >= 2022 else []
            used = set()
            for number, r in enumerate((r for r in rows if r["year"] == year and r["day"] == day), 1):
                info = task_page(fetch.get(f"{TASKS}{r['slug']}/"))
                name = TITLES.get(r["slug"], r["name"])
                if name == r["slug"]:
                    warnings.append(f"{r['slug']}: no title")
                code = match_ojuz(r["slug"], name, oj)
                judge, mirrors = None, []
                if code:
                    used.add(code)
                    judge, mirrors = f"{OJUZ}/problem/view/{code}", [{"judge": "oj.uz", "code": code}]
                elif (year, day) in CF_GYM:
                    gym, names = CF_GYM[(year, day)]
                    letter = "ABCD"[number - 1]
                    if norm_name(names[number - 1]) not in (norm_name(name), norm_name(name.replace("Number of ", ""))):
                        warnings.append(f"gym {gym}{letter} {names[number - 1]!r} differs from {name!r}")
                    judge, mirrors = f"https://codeforces.com/gym/{gym}/problem/{letter}", [{"judge": "codeforces", "code": f"{gym}{letter}"}]
                elif r["slug"] in QOJ:
                    qid, qname = QOJ[r["slug"]]
                    if norm_name(qname) != norm_name(name):
                        warnings.append(f"QOJ {qid} {qname!r} differs from {name!r}")
                    judge, mirrors = f"https://qoj.ac/problem/{qid}", [{"judge": "qoj", "code": str(qid)}]
                else:
                    warnings.append(f"{year} day {day} {r['slug']}: no judge")
                if not info["solution"]:
                    warnings.append(f"{r['slug']}: no official solution on the stats site")
                link = {
                    "judge": judge,
                    "statement": absolute(STATS, info["statement"]) if info["statement"] else None,
                    "solution": absolute(STATS, info["solution"]) if info["solution"] else None,
                    "stats": f"{TASKS}{r['slug']}/",
                }
                problems.append(
                    {
                        "id": f"egoi-{year}-{day}-{number}",
                        "year": year,
                        "round": f"d{day}",
                        "number": number,
                        "name": name,
                        "links": {k: v for k, v in link.items() if v},
                        "mirrors": mirrors,
                        "difficulty": {"avg": r["avg"], "max": r["max"], "full": r["full"], "full_rel": r["full_rel"]},
                        "topics": [],
                    }
                )
            for code, title in oj:
                if code not in used:
                    warnings.append(f"oj.uz {code} ({title}) matched no official task")
            links = {}
            if oj:
                links["judge"] = f"{OJUZ}/problems/source/egoi{year}day{day}"
            elif (year, day) in CF_GYM:
                links["judge"] = f"https://codeforces.com/gym/{CF_GYM[(year, day)][0]}"
            if (year, day) in eolymp:
                links["virtual"] = eolymp[(year, day)]
            else:
                warnings.append(f"{year} day {day}: no Eolymp mirror contest")
            rounds.append({"id": f"d{day}", "label": f"Day {day}", "links": links})
        host = host_site(fetch.get(f"{STATS}/editions/{year}/"))
        editions.append({"year": year, "label": f"EGOI {year}", "links": {"official": host or f"{STATS}/editions/{year}/"}, "rounds": rounds})

    merge_topics(SERIES, problems)
    data = {
        "series": SERIES,
        "name": "European Girls' Olympiad in Informatics",
        "short": "EGOI",
        "retrieved": retrieved(SERIES),
        "note": (
            "Built by scripts/contests/build_egoi.py from the official EGOI statistics site (stats.egoi.org), oj.uz and "
            "Eolymp. Two contest days of four tasks each year; the practice session is left out. `statement` is the "
            "English statement on the stats site (for 2022 and 2024-2026, where several English versions exist, the "
            "plain or international-committee one). `solution` is the official solution on the stats site: a PDF, "
            "except 2022, where it is a ZIP of the jury's files (a written solution for five tasks, only code for "
            "SubsetMex, Lego Wall and Superpiece); 2024 Light Bulbs has no official solution. The 2025 and 2026 titles "
            "come from the English statements, since the stats site lists those tasks by short name. `judge` is the "
            "oj.uz task, matched by name or by the code's suffix and checked on the task page (2022-2026); 2021 links "
            "the Codeforces gym mirror (103148, 103149) and 2024 Garden Decorations and 2026 Census link QOJ, both "
            "checked on pages saved by hand (CF_GYM and QOJ in the builder). Each day also links Eolymp's "
            "mirror contest for a virtual run (sign-in needed). `difficulty` is from the stats site: the average score "
            "of all contestants, the maximum, and the number (and percent) of full scores."
        ),
        "sources": {"official": "https://egoi.org/", "stats": TASKS, "judge": f"{OJUZ}/problems/source/egoi"},
        "difficulty": "ioi-average",
        "first": min(years),
        "last": max(years),
        "editions": editions,
        "problems": problems,
    }
    path = write(SERIES, data)
    print(f"wrote {path}: {len(editions)} contests, {len(problems)} tasks, {sum(1 for p in problems if p['mirrors'])} with a judge")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
