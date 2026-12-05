#!/usr/bin/env python3
"""Build data/contests/boi.json: the Baltic Olympiad in Informatics (BOI) contest tasks, 2010-2026, one row per task.

BOI has two contest days of three tasks (four in 2011). Practice (day 0) tasks are left out.

Sources (all public, fetched politely and cached in .cache/contests/):
- https://boi.cses.fi/contests.php        the BOI archive's list of contests, with each year's host site
- https://boi.cses.fi/tasks.php           the BOI archive: day statements, test data and solutions of every year
- the host site of each year (HOST below)  per-task statements and per-task (or per-day) solutions, where the host
                                            publishes them; dead hosts only through web.archive.org snapshots
- https://oj.uz/problems/source/boi<year>  the oj.uz judge page of each task (matched by the task's short name)
- https://open.kattis.com/problems/<id>    Kattis mirrors of 2017, 2018 and 2023 (checked: title and BOI source)
- https://cses.fi/boi/list/               the CSES BOI Contest Collection: one virtual contest per day

Task order and titles are the official ones, read from the archive's day statements and kept in TASKS (the archive
lists files per day, not task names). A link from a host page is used only if it is present on that page.

Usage: python3 scripts/contests/build_boi.py [--refresh] [--cache-only] [--out DIR]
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

SERIES = "boi"
ARCHIVE = "https://boi.cses.fi"
OJ = "https://oj.uz"
KATTIS = "https://open.kattis.com/problems"
CSES_LIST = "https://cses.fi/boi/list/"
WB = "https://web.archive.org/web"
YEARS = range(2010, 2027)

# Official task order per year: (day, slug, title). Slugs are the organizers' short names (file names).
TASKS: dict[int, list[tuple[int, str, str]]] = {
    2010: [(1, "bears", "BEARs"), (1, "lego", "Lego"), (1, "pcb", "Printed Circuit Board"),
           (2, "bins", "Matching Bins"), (2, "candies", "Candies"), (2, "mines", "Mines")],
    2011: [(1, "grow", "Growing Trees"), (1, "icecream", "Ice Cream"), (1, "lamp", "Switch the Lamp On"),
           (1, "vikings", "Treasures and Vikings"), (2, "meetings", "Meetings"), (2, "plagiarism", "Plagiarism"),
           (2, "polygon", "Polygon"), (2, "treemirroring", "Tree Mirroring")],
    2012: [(1, "brackets", "Brackets"), (1, "mobile", "Mobile"), (1, "peaks", "Peaks"),
           (2, "fire", "Fireworks in RightAngleles"), (2, "melody", "Melody"), (2, "tiny", "Tiny")],
    2013: [(1, "ballmachine", "Ball Machine"), (1, "numbers", "Palindrome-Free Numbers"), (1, "pipes", "Pipes"),
           (2, "brunhilda", "Brunhilda's Birthday"), (2, "tracks", "Tracks in the Snow"), (2, "vim", "Vim")],
    2014: [(1, "coprobber", "Cop and Robber"), (1, "friends", "Three Friends"), (1, "sequence", "Sequence"),
           (2, "demarcation", "Demarcation"), (2, "portals", "Portals"), (2, "postmen", "Senior Postmen")],
    2015: [(1, "bow", "Bowling"), (1, "edi", "Editor"), (1, "net", "Network"),
           (2, "fil", "File Paths"), (2, "hac", "Hacker"), (2, "tug", "Tug of War")],
    2016: [(1, "bosses", "Bosses"), (1, "park", "Park"), (1, "spiral", "Spiral"),
           (2, "cities", "Cities"), (2, "maze", "Maze"), (2, "swap", "Swap")],
    2017: [(1, "politicaldevelopment", "Political Development"), (1, "railway", "Railway"), (1, "toll", "Toll"),
           (2, "catinatree", "Cat in a tree"), (2, "friends", "Friends"), (2, "plusminus", "Plus Minus")],
    2018: [(1, "polygon", "Love Polygon"), (1, "dna", "Martian DNA"), (1, "worm", "Worm Worries"),
           (2, "alternating", "Alternating Current"), (2, "genetics", "Genetics"), (2, "paths", "Paths")],
    2019: [(1, "flash", "Flash Memory"), (1, "nautilus", "Nautilus"), (1, "valley", "Alpine Valley"),
           (2, "kitchen", "Tom's Kitchen"), (2, "necklace", "Necklace"), (2, "olymp", "Olympiads")],
    2020: [(1, "colors", "Colors"), (1, "mixture", "Mixture"), (1, "joker", "Joker"),
           (2, "graph", "Graph"), (2, "village", "Village"), (2, "viruses", "Viruses")],
    2021: [(1, "books", "A Difficult(y) Choice"), (1, "servers", "Inside information"),
           (1, "watchmen", "From Hacks to Snitches"), (2, "prison", "The short shank; Redemption"),
           (2, "swaps", "The Collection Game"), (2, "xanadu", "The Xana coup")],
    2022: [(1, "art", "Art Collections"), (1, "events", "Event Hopping"), (1, "vault", "Uplifting Excursion"),
           (2, "communication", "Flight to the Ford"), (2, "island", "Stranded Far From Home"),
           (2, "passes", "Boarding Passes")],
    2023: [(1, "astronomer", "Astronomer"), (1, "staringcontest", "Staring Contest"), (1, "tycho", "Tycho"),
           (2, "minequake", "Minequake"), (2, "mineraldeposits", "Mineral deposits"), (2, "sequence", "Sequence")],
    2024: [(1, "jobs", "Jobs"), (1, "portal", "Portal"), (1, "trains", "Trains"),
           (2, "fire", "Fire"), (2, "tiles", "Tiles"), (2, "wall", "Flooding Wall")],
    2025: [(1, "boi", "BOI acronym"), (1, "tou", "Tour"), (1, "tow", "Tower"),
           (2, "dev", "Developer"), (2, "exp", "Exponents"), (2, "gcd", "Gingerbread")],
    2026: [(1, "blocks", "Blocks"), (1, "island", "Island"), (1, "journey", "Tourist's Journey"),
           (2, "distances", "Distances"), (2, "hamilton", "Hamilton"), (2, "sort", "Sort")],
}

# Host site of each year. `official`: the page linked as the edition's official page. `pages`: pages whose links are
# searched. `statement` / `solution`: regexes (with {slug} and {day}) that pick the task's English statement and its
# official solution among those links. `solution_day`: the solution file covers a whole day. `archived`: the host is
# dead (or changed) and the official page is a web.archive.org snapshot.
HOST: dict[int, dict] = {
    2010: {"official": "https://boi2010.eio.ee/",
           "pages": ["https://boi2010.eio.ee/boi.tasks.1.html", "https://boi2010.eio.ee/boi.tasks.2.html",
                     "https://boi2010.eio.ee/boi.tasks.sol.html"],
           "statement": r"/tasks/{slug}\.eng\.pdf$", "solution": r"/tasks/{slug}sol\.pdf$"},
    2011: {"official": f"{WB}/20120207224338/http://www.boi2011.dk/index.php/tasks", "archived": True},
    2012: {"official": "http://www.boi2012.lv/", "pages": ["http://www.boi2012.lv/tasks"],
           "statement": r"/data/day{day}/eng/{slug}\.pdf$", "solution": r"/data/day{day}/spoilers/{slug}\.pdf$"},
    2013: {"official": "https://boi2013.informatik-olympiade.de/"},
    2014: {"official": "http://www.boi2014.lmio.lt/", "pages": ["http://www.boi2014.lmio.lt/tasks.html"],
           "statement": r"/tasks/{slug}-en\.pdf$"},
    2015: {"official": f"{WB}/20160506025647/http://boi2015.mimuw.edu.pl/305_Tasks", "archived": True},
    2016: {"official": "https://www.cs.helsinki.fi/group/boi2016/tasks.shtml"},
    # The live boi2017.org page now carries an unrelated advertising link, so the official page is a snapshot.
    2017: {"official": f"{WB}/20170630001728/http://www.boi2017.org/", "archived": True},
    2018: {"official": "https://boi2018.progolymp.se/tasks/", "pages": ["https://boi2018.progolymp.se/tasks/"],
           "solution": r"/spoiler-day{day}\.pdf$", "solution_day": True},
    2019: {"official": "https://boi2019.eio.ee/tasks/", "pages": ["https://boi2019.eio.ee/tasks/"],
           "statement": r"/{slug}\.en_\.pdf$", "solution": r"/{slug}\.sol_\.en[-_0-9]*\.pdf$"},
    2020: {"official": "http://www.boi2020.lv/tasks.html", "pages": ["http://www.boi2020.lv/tasks.html"],
           "statement": r"data/tasks/en/day{day}/{slug}\.pdf$", "solution": r"data/spoilers/{slug}\.pdf$"},
    2021: {"official": "https://www.boi2021.de/index.php/tasks/", "pages": ["https://www.boi2021.de/index.php/tasks/"],
           "statement": r"/statement-boi2021-{day}-{slug}-en\.pdf$", "solution": r"/{slug}-spoiler\.pdf$"},
    2022: {"official": "https://www.boi2022.de/index.php/tasks/", "pages": ["https://www.boi2022.de/index.php/tasks/"],
           "statement": r"/boi2022-day{day}-{slug}\.pdf$", "solution": r"/boi2022-day{day}-{slug}-spoiler\.pdf$"},
    2023: {"official": "https://boi2023.org/tasks"},
    2024: {"official": "https://boi2024.lmio.lt/tasks/", "pages": ["https://boi2024.lmio.lt/tasks/"],
           "statement": r"/tasks/d{day}-{slug}-statement\.pdf$"},
    2025: {"official": "https://boi2025.mat.umk.pl/problem_data.php", "pages": ["https://boi2025.mat.umk.pl/problem_data.php"],
           "statement": r"/tasks/{slug}zad\.pdf$", "solution": r"/tasks/{slug}-editorial\.pdf$"},
    2026: {"official": "https://boi2026.cses.fi/tasks/", "pages": ["https://boi2026.cses.fi/tasks/"],
           "statement": r"/tasks/BOI%202026%20Day%20{day}\.pdf$"},
}

# oj.uz codes that are not BOI<yy>_<slug>.
OJ_CODES = {(2019, "olymp"): ["BOI19_olympiads"], (2019, "necklace"): ["BOI19_necklace1", "BOI19_necklace4"]}

# Kattis mirrors, checked by the builder (page title and BOI source line).
KATTIS_IDS = {
    2017: {"politicaldevelopment": "politicaldevelopment", "railway": "railway2", "toll": "toll",
           "catinatree": "catinatree", "friends": "friends2", "plusminus": "plusminus"},
    2018: {"polygon": "lovepolygon", "dna": "martiandna", "worm": "worm", "alternating": "alternating",
           "genetics": "genetics2", "paths": "paths"},
    2023: {s: s for s in ("astronomer", "staringcontest", "tycho", "minequake", "mineraldeposits", "sequence")},
}

NOTE = (
    "Built by scripts/contests/build_boi.py from the BOI archive (boi.cses.fi: day statements, test data and solution "
    "files of every year), the host site of each year, oj.uz, Kattis and the CSES BOI Contest Collection. One edition "
    "per year with rounds d1 and d2 (practice tasks are left out); tasks are numbered across the two days in the "
    "official order (four tasks a day in 2011, three otherwise). `statement` is the host's English statement of the "
    "task where the host publishes one per task, else the archive's statement booklet of the day (all tasks of that "
    "day in one PDF). `solution` is the host's official solution (spoiler, analysis or editorial) of the task; 2018 "
    "publishes one spoiler per day, so its tasks share it. The edition's `solutions` is the archive's solutions file: "
    "solution texts for 2010-2014 and 2019, only solution code for 2015-2018 and 2020-2026. 2024's official "
    "explanations sit inside the host's task package (boi2024tasks.zip), so topic records cite <zip>#<member>. "
    "Official pages of dead or changed host sites (2011, 2015, 2017) are web.archive.org snapshots (2012, 2016 and "
    "2017). `judge` is oj.uz where it has the task (oj.uz has no 2010 or 2012 tasks, only Growing Trees from 2011, and "
    "not 2016 Maze or 2019 Flash Memory); `mirrors` also lists the Kattis copies of 2017, 2018 and 2023. The 2019 "
    "Necklace is split on oj.uz into subtasks 1-3 and subtask 4. The round's `virtual` link is the CSES virtual contest of that day (2005-2026 except 2022; CSES needs "
    "a login, so single tasks are not linked). QOJ refuses scripted requests and is not linked. No difficulty "
    "column: BOI publishes no per-task statistics."
)


def links(page: str, base: str) -> list[str]:
    """Absolute hrefs of every link (quoted or not)."""
    page = re.sub(r"(?s)<(script|style).*?</\1>", "", page)
    out = []
    for m in re.finditer(r"""<a\b[^>]*?href=(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", page):
        href = html.unescape(m.group(1) or m.group(2) or m.group(3) or "").strip()
        if href and not href.startswith(("#", "javascript:", "mailto:")):
            out.append(absolute(base, href))
    return out


def absolute(base: str, href: str) -> str:
    if href.startswith("//"):
        return "https:" + href
    if re.match(r"^[a-z]+://", href):
        return href
    root = re.match(r"^[a-z]+://[^/]+", base).group(0)
    if href.startswith("/"):
        return root + href
    folder = base if base.endswith("/") else base.rsplit("/", 1)[0] + "/"
    parts = (folder[len(root):] + href).split("/")
    stack: list[str] = []
    for p in parts:
        if p == "..":
            if len(stack) > 1:
                stack.pop()
        elif p != ".":
            stack.append(p)
    return root + "/".join(stack)


def pick(hrefs: list[str], pattern: str | None, day: int, slug: str) -> str | None:
    if not pattern:
        return None
    rx = re.compile(pattern.format(day=day, slug=re.escape(slug)))
    return next((h for h in hrefs if rx.search(h)), None)


def archive_files(fetch: Fetcher) -> dict[int, dict[str, str]]:
    """Year -> {'day1', 'day2', 'tests', 'solutions'} from the archive's tasks page."""
    out: dict[int, dict[str, str]] = {}
    for href in links(fetch.get(f"{ARCHIVE}/tasks.php"), f"{ARCHIVE}/tasks.php"):
        if m := re.search(r"/files/boi(\d{4})_(day1|day2|tests|solutions)\.(pdf|zip)$", href):
            out.setdefault(int(m.group(1)), {})[m.group(2)] = href
    return out


def host_sites(fetch: Fetcher) -> dict[int, str]:
    """Year -> host website as listed on the archive's contests page (checked against HOST)."""
    page = fetch.get(f"{ARCHIVE}/contests.php")
    rows = re.findall(r"(?s)<tr>(.*?)</tr>", page)
    out = {}
    for tr in rows:
        y = re.search(r"\b(19|20)\d{2}\b", re.sub(r"<[^>]+>", " ", tr))
        h = re.search(r'href="(https?://[^"]+)"', tr)
        if y and h:
            out[int(y.group(0))] = h.group(1)
    return out


def oj_tasks(fetch: Fetcher, years: set[int], warnings: list[str]) -> dict[int, dict[str, tuple[int, str, str]]]:
    """Year -> {code: (day, code, name)} from oj.uz."""
    index = fetch.get(f"{OJ}/problems/source/boi")
    have = {int(y) for y in re.findall(r'href="/problems/source/boi(\d{4})"', index)}
    out: dict[int, dict[str, tuple[int, str, str]]] = {}
    for year in sorted(years & have):
        page = fetch.get(f"{OJ}/problems/source/boi{year}")
        day, rows = None, {}
        for m in re.finditer(r'href="/problem(?:s/source/boi\d{4}day(\d)|/view/([A-Za-z0-9_]+))"[^>]*>([^<]*)<', page):
            if m.group(1):
                day = int(m.group(1))
            elif day:
                rows[m.group(2)] = (day, m.group(2), html.unescape(m.group(3)).strip())
        out[year] = rows
        if not rows:
            warnings.append(f"{year}: no tasks on oj.uz")
    return out


def cses_days(fetch: Fetcher) -> dict[tuple[int, int], str]:
    """(year, day) -> CSES virtual contest of that day."""
    page = fetch.get(CSES_LIST)
    out, year = {}, None
    for m in re.finditer(r'<h[1-4][^>]*>\s*BOI (\d{4})\s*</h[1-4]>|href="(https://cses\.fi/\d+/list/)"[^>]*>\s*Contest day (\d)', page):
        if m.group(1):
            year = int(m.group(1))
        elif year:
            out[(year, int(m.group(3)))] = m.group(2)
    return out


def kattis(fetch: Fetcher, year: int, slug: str, title: str, warnings: list[str]) -> str | None:
    pid = KATTIS_IDS.get(year, {}).get(slug)
    if not pid:
        return None
    url = f"{KATTIS}/{pid}"
    try:
        page = fetch.get(url)
    except Exception as exc:  # noqa: BLE001 - a missing mirror only loses a link
        warnings.append(f"{year} {slug}: Kattis {pid} failed ({exc})")
        return None
    t = re.search(r"<title>([^<]*)", page)
    name = html.unescape(t.group(1)).split("–")[0].split("&ndash;")[0].strip() if t else ""
    src = re.search(rf"(Baltic Olympiad in Informatics {year}|BOI {year})", page)
    if norm_name(name) != norm_name(title) or not src:
        warnings.append(f"{year} {slug}: Kattis {pid} is {name!r} / source {bool(src)}; not linked")
        return None
    return url


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refresh", action="store_true")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)

    warnings: list[str] = []
    files = archive_files(fetch)
    sites = host_sites(fetch)
    oj = oj_tasks(fetch, set(YEARS), warnings)
    virtual = cses_days(fetch)

    editions, problems = [], []
    for year in sorted(YEARS, reverse=True):
        host = HOST[year]
        listed = sites.get(year, "")
        if not listed:
            warnings.append(f"{year}: no host site on the archive's contests page")
        hrefs: list[str] = []
        for page_url in host.get("pages", []):
            hrefs += links(fetch.get(page_url), page_url)
        arch = files.get(year, {})
        oj_year = oj.get(year, {})
        used_oj: set[str] = set()
        days = sorted({d for d, _, _ in TASKS[year]})
        number = 0
        for day in days:
            for d, slug, title in TASKS[year]:
                if d != day:
                    continue
                number += 1
                statement = pick(hrefs, host.get("statement"), day, slug) or arch.get(f"day{day}")
                if host.get("statement") and not pick(hrefs, host.get("statement"), day, slug):
                    warnings.append(f"{year} {slug}: no per-task statement on the host page")
                solution = pick(hrefs, host.get("solution"), day, slug)
                if host.get("solution") and not solution and (year, slug) != (2012, "tiny"):
                    warnings.append(f"{year} {slug}: no solution on the host page")
                codes = OJ_CODES.get((year, slug), [f"BOI{year % 100:02d}_{slug}"])
                codes = [c for c in codes if c in oj_year]
                for c in codes:
                    used_oj.add(c)
                    if oj_year[c][0] != day:
                        warnings.append(f"{year} {slug}: oj.uz lists {c} under day {oj_year[c][0]}")
                kat = kattis(fetch, year, slug, title, warnings)
                mirrors = [{"judge": "oj.uz", "code": c} for c in codes]
                if kat:
                    mirrors.append({"judge": "kattis", "code": KATTIS_IDS[year][slug]})
                judge = f"{OJ}/problem/view/{codes[0]}" if codes else kat
                link = {"judge": judge, "statement": statement, "solution": solution}
                problems.append(
                    {
                        "id": f"boi-{year}-{number}",
                        "year": year,
                        "round": f"d{day}",
                        "number": number,
                        "name": title,
                        "links": {k: v for k, v in link.items() if v},
                        "mirrors": mirrors,
                        "topics": [],
                    }
                )
        for code in sorted(set(oj_year) - used_oj):
            if oj_year[code][0] in days:
                warnings.append(f"{year}: oj.uz task {code} ({oj_year[code][2]}) not matched")

        rounds = []
        for day in days:
            judge = f"{OJ}/problems/source/boi{year}day{day}" if any(v[0] == day for v in oj_year.values()) else None
            rounds.append({"id": f"d{day}", "label": f"Day {day}",
                           "links": {k: v for k, v in {"judge": judge, "virtual": virtual.get((year, day))}.items() if v}})
        elinks = {"official": host["official"], "solutions": arch.get("solutions"), "tests": arch.get("tests")}
        editions.append({"year": year, "label": f"BOI {year}", "links": {k: v for k, v in elinks.items() if v}, "rounds": rounds})

    merge_topics(SERIES, problems)
    data = {
        "series": SERIES,
        "name": "Baltic Olympiad in Informatics",
        "short": "BOI",
        "retrieved": retrieved(SERIES),
        "note": NOTE,
        "sources": {"official": f"{ARCHIVE}/tasks.php", "contests": f"{ARCHIVE}/contests.php",
                    "judge": f"{OJ}/problems/source/boi", "virtual": CSES_LIST, "archive": "https://web.archive.org/"},
        "difficulty": "none",
        "first": min(e["year"] for e in editions),
        "last": max(e["year"] for e in editions),
        "editions": editions,
        "problems": problems,
    }
    path = write(SERIES, data)
    print(f"wrote {path}: {len(editions)} contests, {len(problems)} tasks, "
          f"{sum(1 for p in problems if 'oj.uz' in p['links'].get('judge', ''))} on oj.uz")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
