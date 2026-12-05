#!/usr/bin/env python3
"""Build data/contests/ceoi.json: the Central European Olympiad in Informatics (CEOI), 2010-2026, one row per task.

Sources (all public, fetched politely and cached in .cache/contests/):
- https://ceoi.elte.hu/tasks-archive.html       the official CEOI task archive: one package (zip) per year or per day
- https://ceoi.elte.hu/history.html             the host site of every year
- the host sites (HOST below)                   official statements and solutions, linked per task; the pages listed in
                                                CHECK_PAGES are fetched and every link taken from them is checked to be
                                                on the page
- https://github.com/asociatia-sepi/archive     the 2025 organizer's task archive (statements, two editorials)
- https://oj.uz/problems/source/ceoiYYYY        the oj.uz judge page of every task (codes checked against the year page)

Statements and solutions were read by hand on 2026-12-04 and are listed in TASKS: CEOI hosts publish them in a different
shape every year (one booklet per day, one PDF per task, a zip per day), so a table checked against the fetched pages is
clearer than one parser per year. Dead host sites are linked through Wayback snapshots (the 2010 statements and day 2
solutions, the 2011 booklet, every 2018 file); such editions carry "archived": "wayback". The 2019 host domain (ceoi.sk)
now serves a spam site: it is never fetched or linked, nor any Wayback copy of it; 2019 statements link the official
archive package instead.

Usage: python3 -I scripts/contests/build_ceoi.py [--refresh] [--cache-only] [--out DIR]
Topics are not produced here; existing ones (and no_topic records) are kept (see common.merge_topics).
"""

from __future__ import annotations

import argparse
import html
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import Fetcher, add_rebuild_args, apply_rebuild_args, merge_topics, retrieved, write  # noqa: E402

SERIES = "ceoi"
ARCHIVE = "https://ceoi.elte.hu/tasks-archive.html"
HISTORY = "https://ceoi.elte.hu/history.html"
R2 = "https://pub-c71fbfb93f5d4313882b1b61fb553424.r2.dev"
OJ = "https://oj.uz"
WB = "https://web.archive.org/web"
BLOCKED = ("ceoi.sk", "apio-olympiad.org")  # domains taken over by spam or gambling sites: never fetched or linked
YEARS = range(2010, 2027)

H26 = "https://ceoi2026.acm.si/res"
GH25 = "https://github.com/asociatia-sepi/archive/blob/main/CEOI-2025"
H24 = "https://ceoi2024.fi.muni.cz/page/tasks"
H23 = "https://www.ceoi2023.de/wp-content/uploads/2023/09"
H22 = "https://hsin.hr/ceoi/competition"
H21 = "https://ceoi.hsin.hr/2021/competition"
H20 = "https://ceoi2020.inf.elte.hu/_mirror/assets"
H18 = "https://ceoi2018.pl/wp-content/uploads/2018/08"
H17 = "https://ceoi2017.acm.si/files"
H16 = "http://www.ceoi2016.ro/wp-content/uploads/2016/08"
H15 = "https://ceoi2015.fi.muni.cz"
H14 = "https://ceoi2014.informatik-olympiade.de/wp-content/uploads/2014/06"
H13 = "https://ceoi2013.hsin.hr/tasks"
H12 = "https://ceoi2012.elte.hu/_mirror/assets"
KSP10 = "people.ksp.sk/~misof/ceoi2010"
BOOK11 = f"{WB}/20140925101939/http://mimuw.edu.pl/~ceoi2011/docs/ceoi.pdf"

# Per edition: host page ("official"), the archive package(s) of the year, and how its links were obtained.
HOST: dict[int, dict] = {
    2026: {"official": "https://ceoi2026.acm.si/", "city": "Ljubljana, Slovenia"},
    2025: {"official": "https://ceoi2025.utcluj.ro/", "city": "Cluj-Napoca, Romania"},
    2024: {"official": f"{H24}/", "city": "Brno, Czechia"},
    2023: {"official": "https://www.ceoi2023.de/index.php/tasks/", "city": "Magdeburg, Germany"},
    2022: {"official": f"{H22}/", "city": "Varaždin, Croatia"},
    2021: {"official": f"{H21}/", "city": "Zagreb, Croatia (online)"},
    2020: {"official": "https://ceoi2020.inf.elte.hu/contest/tasks/index.html", "city": "Nagykanizsa, Hungary (online)"},
    2019: {"city": "Bratislava, Slovakia"},
    2018: {"official": f"{WB}/20191212164416/https://ceoi2018.pl/tasks/", "city": "Warsaw, Poland", "archived": "wayback"},
    2017: {"official": "https://ceoi2017.acm.si/index.html@file=competition%252Ftasks.html", "city": "Ljubljana, Slovenia"},
    2016: {"official": "http://www.ceoi2016.ro/competition/tasks/", "city": "Piatra Neamț, Romania"},
    2015: {"official": f"{H15}/tasks.php", "city": "Brno, Czech Republic"},
    2014: {"official": "https://ceoi2014.informatik-olympiade.de/?page_id=473", "city": "Jena, Germany"},
    2013: {"official": "https://ceoi2013.hsin.hr/tasks.php", "city": "Primošten, Croatia"},
    2012: {"official": "https://ceoi2012.elte.hu/contest/tasks/index.html", "city": "Tata, Hungary"},
    2011: {"official": f"{WB}/20120325045511/http://ceoi2011.mimuw.edu.pl/tasks/", "city": "Gdynia, Poland", "archived": "wayback"},
    2010: {"official": "https://ceoi2010.ics.upjs.sk/tasks/", "city": "Košice, Slovakia", "archived": "wayback"},
}

# Host pages fetched to check that the per-task links below are really published there (live pages only).
CHECK_PAGES = {
    2026: "https://ceoi2026.acm.si/",
    2024: f"{H24}/",
    2023: "https://www.ceoi2023.de/index.php/tasks/",
    2022: f"{H22}/",
    2021: f"{H21}/",
    2020: "https://ceoi2020.inf.elte.hu/contest/tasks/index.html",
    2017: "https://ceoi2017.acm.si/index.html@file=competition%252Ftasks.html",
    2016: "http://www.ceoi2016.ro/competition/tasks/",
    2015: f"{H15}/tasks.php",
    2014: "https://ceoi2014.informatik-olympiade.de/?page_id=473",
    2013: "https://ceoi2013.hsin.hr/tasks.php",
    2012: "https://ceoi2012.elte.hu/contest/tasks/index.html",
}

# The 2020 and 2012 hosts serve their files under content hashes; (statement, solution) per task in page order.
M20 = [
    ("54930917046e6114a9b675107d3dd97f1543a851dc29f4b1afc7286f627f973f.pdf", "a1995595d86e1a0a8e92d1da6c49468eb2660eb9876fc3a1da50250a932d38e8.bin"),
    ("546ae1795970d851ac9b9c9517fb7b010364d99bbfd12a38106327464fd8cf88.pdf", "561f9f11516afa39bf55dc95b7048f2f447d9571677e1288d726ca3418b573ff.bin"),
    ("020309c8561a55a11109913c78a6ae732ad04cbf57779a559eb09b81f808373c.pdf", "c03b3fbd00e03208ee60715fc368b3ec9737eaed64883eb1ff0eb237261926b0.bin"),
    ("ac46caae37bce3c653e01fc9b86c5a780983931e6495b44ac7714fff12bec98b.pdf", "8e7b15761de182d2f831c059d036b61fd252f4f722142e1b3faeab186ed21dc2.bin"),
    ("c190087d3a7ff199b71de8e0337193aa483e0dbf0dd5fdd5317d263353bbe620.pdf", "becec3758c01abc8e6363438071492e6cd649f3123b2c5fbf9bead7fdc0bdd09.bin"),
    ("3e130d7031efe2601dc98359664bd65aee7f80610cba18783e9772058b09743c.pdf", "c0308b69d2fab754da6d2c1e8dbb806ef2d403b89405971a9fd7e31ff650688d.bin"),
]
M12 = [
    ("04bcdb04bf820424ad6c94e7f46fa6ce659df97ec5042231969118606025e6e4", "199c7bc5dbc8c32721f3f9373b1f5a6d125b6ccf4c73151efa617fb065c60f74"),
    ("c957e159321baf1cb92ab4369a964fd4ddc6118ebafbe4bc1de15cccf0ff88c7", "54346cd23a3b749dc5de88db1fe423f88184ae360f341d12e00426af1740420a"),
    ("8d9be9a2746325144f460d0aa4aca6ea9f0d1f72794bd1af68a5c65eccc7e0ee", "09c0af8a5b221134ae1d04810eaf886ad0971463f1b4ea09d9d69ec56eff3316"),
    ("266bdbff36500cdfcba3c19e7ebf7f776fa9ba509d729f6396eef43afbb338ea", "0eb643a33f3e1bf5426f45b2f8702858d7be23a298d52f5f4b023078689ba56c"),
    ("602b8d9eee40a02796adeae57e9dc604821efd0b1a00d2d7fc1e137c091c919b", "1677b9cbd619788da70fa9caa8ca052a91f492b8f2e84f2ec289af25dd5f8fc0"),
    ("e2bbceced8e1fed0f3903cf47ce62cd4e40d30ae6b60fb381f478598e17493a9", "dbb85a6c5f0e42ab6f851dc8a7668e9d6f63545a17961e90e999cd09e94e233a"),
]
# Wayback snapshots of the dead 2010 and 2018 hosts (statement file -> timestamp), found with the Wayback CDX API.
WB10 = {"ari-eng": "20240318140822", "bod-eng": "20240318141219", "mp3-eng": "20240318141357", "pin-eng": "20240318141956", "tow-eng": "20240318142511"}
WB18 = {"clo": "20220331094636", "glo": "20220518055839", "lot": "20220518053544", "fib": "20220518070834", "toy": "20220518065019", "tri": "20220518063638"}
SOL18 = {1: f"{WB}/20220518055144/{H18}/solutions_day1.pdf", 2: f"{WB}/20220518073933/{H18}/day2.pdf"}


def t(day: int, name: str, oj: str | None, statement: str | None, solution: str | None) -> dict:
    return {"day": day, "name": name, "oj": oj, "statement": statement, "solution": solution}


def tasks_of(year: int) -> list[dict]:
    """The tasks of one year in contest order (day 1, then day 2), checked by hand against the official files."""
    if year == 2026:
        s = lambda d: f"{H26}/CEOI26-day{d}-tasks.pdf"  # noqa: E731
        e = lambda d: f"{H26}/CEOI26-day{d}-solutions.pdf"  # noqa: E731
        return [t(1, "Birdwatchers", "CEOI26_birdwatchers", s(1), e(1)), t(1, "DFS", "CEOI26_dfs", s(1), e(1)),
                t(1, "Treasure Hunt", "CEOI26_hunt", s(1), e(1)), t(2, "Flower Cutting", "CEOI26_flowers", s(2), e(2)),
                t(2, "Towers", "CEOI26_towers", s(2), e(2)), t(2, "Vim", "CEOI26_vim", s(2), e(2))]
    if year == 2025:
        s = lambda d, f: f"{GH25}/{d}/statements/{f}-ISC.pdf"  # noqa: E731
        return [t(1, "Highest", "CEOI25_highest", s("Highest", "highest"), f"{GH25}/Highest/Editorial-highest.pdf"),
                t(1, "Boardgame Expo", "CEOI25_boardgames", s("Boardgames", "boardgames"), f"{GH25}/Boardgames/boardgames-editorial.pdf"),
                t(1, "Lawnmower", "CEOI25_lawnmower", s("Lawn%20Mower", "lawnmower"), None),
                t(2, "Equalmex", "CEOI25_equalmex", s("Equalmex", "equalmex"), None),
                t(2, "Splits", "CEOI25_splits", s("Splits", "splits"), None),
                t(2, "Theseus", "CEOI25_theseus", s("Theseus", "theseus"), None)]
    if year == 2024:
        x = lambda d, n, name, oj: t(d, name, oj, f"{H24}/statements/{n}.pdf", f"{H24}/editorials/{n}.pdf")  # noqa: E731
        return [x(1, "battle", "Naval Battle", "CEOI24_battle"), x(1, "covid", "COVID Tests", "CEOI24_covid"),
                x(1, "editor", "Text Editor", "CEOI24_editor"), x(2, "toy", "Toy", "CEOI24_toy"),
                x(2, "stations", "Petrol Stations", "CEOI24_stations"), x(2, "sprinklers", "Sprinklers", "CEOI24_sprinklers")]
    if year == 2023:
        x = lambda d, n, name, oj, spoiler=True: t(d, name, oj, f"{H23}/{n}.pdf", f"{H23}/{n}-spoiler.pdf" if spoiler else None)  # noqa: E731
        return [x(1, "1-light", "A Light Inconvenience", "CEOI23_light"),
                x(1, "2-grading-server", "Bring Down the Grading Server", "CEOI23_gradingserver"),
                x(1, "3-balance", "Brought Down the Grading Server?", "CEOI23_balance"),
                x(2, "4-trade", "Tricks of the Trade", "CEOI23_trade"),
                x(2, "5-incursion", "The Ties That Guide Us", "CEOI23_incursion"),
                x(2, "6-avoid", "How to Avoid Disqualification in 75 Easy Steps", "CEOI23_avoid", False)]
    if year in (2022, 2021):
        base = H22 if year == 2022 else H21
        s = lambda d: f"{base}/ceoi{year}_day{d}_tasks.pdf"  # noqa: E731
        e = lambda d: f"{base}/ceoi{year}_day{d}_editorial.pdf"  # noqa: E731
        names = (["Abracadabra", "Homework", "Prize", "Drawing", "Measures", "Parking"] if year == 2022
                 else ["Diversity", "L-triominoes", "Newspapers", "Stones", "Tortoise", "Wells"])
        codes = (["abracadabra", "homework", "prize", "drawing", "measures", "parking"] if year == 2022
                 else ["diversity", "ltriominoes", "newspapers", None, "tortoise", "wells"])
        yy = str(year)[2:]
        return [t(1 + i // 3, n, f"CEOI{yy}_{c}" if c else None, s(1 + i // 3), e(1 + i // 3)) for i, (n, c) in enumerate(zip(names, codes))]
    if year == 2020:
        names = [("Fancy Fence", "fancyfence"), ("Roads", "roads"), ("Star Trek", "startrek"),
                 ("The Potion of Great Power", "potion"), ("Spring Cleaning", "cleaning"), ("Chess Rush", "chessrush")]
        return [t(1 + i // 3, n, f"CEOI20_{c}", f"{H20}/{M20[i][0]}", f"{H20}/{M20[i][1]}") for i, (n, c) in enumerate(names)]
    if year == 2019:
        pack = f"{R2}/2019.zip"
        names = [("Building Skyscrapers", "skyscrapers"), ("Cubeword", "cubeword"), ("Dynamic Diameter", "diameter"),
                 ("Amusement Park", "amusementpark"), ("Magic Tree", "magictree"), ("Scissors and Tape", "scissors")]
        return [t(1 + i // 3, n, f"CEOI19_{c}", pack, None) for i, (n, c) in enumerate(names)]
    if year == 2018:
        names = [("Cloud Computing", "clo"), ("Global Warming", "glo"), ("Lottery", "lot"),
                 ("Fibonacci Representations", "fib"), ("Toys", "toy"), ("Triangles", "tri")]
        return [t(1 + i // 3, n, f"CEOI18_{c}", f"{WB}/{WB18[c]}/{H18}/{c}.pdf", SOL18[1 + i // 3]) for i, (n, c) in enumerate(names)]
    if year == 2017:
        names = [("One-Way Streets", "oneway"), ("Sure Bet", "sure"), ("Mousetrap", "mousetrap"),
                 ("Building Bridges", "building"), ("Chase", "chase"), ("Palindromic Partitions", "palindromic")]
        return [t(1 + i // 3, n, f"CEOI17_{c}", f"{H17}/ceoi2017-statements-day{1 + i // 3}.zip",
                  f"{H17}/ceoi2017-solutions-day{1 + i // 3}.pdf") for i, (n, c) in enumerate(names)]
    if year == 2016:
        names = [("ICC", "icc"), ("Kangaroo", "kangaroo"), ("Trick", "trick"), ("Match", "match"), ("Popeala", "popeala"), ("Router", "router")]
        # The host's popeala-solution.pdf is the solution of another task (counting topological orderings), so it is
        # not linked as the Popeala solution.
        return [t(1 + i // 3, n, None if c == "trick" else f"CEOI16_{c}", f"{H16}/{c}-statement.pdf",
                  None if c == "popeala" else f"{H16}/{c}-solution.pdf") for i, (n, c) in enumerate(names)]
    if year == 2015:
        names = [("Potemkin Cycle", "indcyc"), ("Calvinball Championship", "teams"), ("Pipes", "pipes"),
                 ("Ice Hockey World Championship", "bobek"), ("Nuclearia", "nuclearia"), ("Calvinball Championship, Again", None)]
        return [t(1 + i // 3, n, f"CEOI15_{c}" if c else None, f"{H15}/day{1 + i // 3}/eng/day{1 + i // 3}task{1 + i % 3}-eng.pdf",
                  f"{H15}/solutions/solutions{1 + i // 3}.pdf") for i, (n, c) in enumerate(names)]
    if year == 2014:
        names = [("Carnival", "carnival", "CEOI14_carnival"), ("The Forest of Fangorn", "fangorn", "CEOI14_fangorn"),
                 ("Question", "question", "CEOI14_question_grader"), ("007", "007", "CEOI14_007"), ("Cake", "cake", "CEOI14_cake"),
                 ("Wall", "wall", "CEOI14_wall")]
        return [t(1 + i // 3, n, oj, f"{H14}/{f}.pdf", f"{H14}/{f}-spoiler.pdf") for i, (n, f, oj) in enumerate(names)]
    if year == 2013:
        names = [("Treasure", "CEOI13_treasure2"), ("Tram", "CEOI13_tram"), ("Splot", None),
                 ("Board", "CEOI13_board"), ("Adriatic", "CEOI13_adriatic"), ("Watering", None)]
        return [t(1 + i // 3, n, oj, f"{H13}/tasks_day{1 + i // 3}.pdf", f"{H13}/tasks_and_solutions.pdf") for i, (n, oj) in enumerate(names)]
    if year == 2012:
        names = [("Job Scheduling", "CEOI12_jobs"), ("Printed Circuit Board", "CEOI12_circuit"), ("Sailing Race", "CEOI12_race"),
                 ("Highway Design", "CEOI12_highway"), ("Waste Recycling", None), ("Network", None)]
        return [t(1 + i // 3, n, oj, f"{H12}/{M12[i][0]}.pdf", f"{H12}/{M12[i][1]}.pdf") for i, (n, oj) in enumerate(names)]
    if year == 2011:
        names = [("Balloons", "bal"), ("Matching", "mat"), ("Treasure Hunt", "tre"), ("Hotel", "hot"), ("Teams", "tea"), ("Traffic", "tra")]
        return [t(1 + i // 3, n, f"CEOI11_{c}", BOOK11, BOOK11) for i, (n, c) in enumerate(names)]
    if year == 2010:
        sol2 = f"{WB}/20151010103852/http://{KSP10}/sol2.pdf"
        st = lambda f: f"{WB}/{WB10[f]}/https://{KSP10}/{f}.pdf" if f in WB10 else f"{R2}/2010.zip"  # noqa: E731
        return [t(1, "The Alliances", None, st("all-eng"), None), t(1, "An Arithmetic Rectangle", None, st("ari-eng"), None),
                t(1, "Bodyguards", "CEOI10_bodyguards", st("bod-eng"), None), t(2, "The MP3 Player", "CEOI10_mp3player", st("mp3-eng"), sol2),
                t(2, "PIN", "CEOI10_pin", st("pin-eng"), sol2), t(2, "A Huge Tower", "CEOI10_tower", st("tow-eng"), sol2)]
    raise ValueError(year)


def page_links(page: str) -> set[str]:
    return {html.unescape(h) for h in re.findall(r'href=["\']([^"\']+)["\']', page)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refresh", action="store_true")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)

    archive_links = page_links(fetch.get(ARCHIVE))
    packages: dict[int, list[str]] = {}
    for href in sorted(archive_links):
        if m := re.fullmatch(re.escape(R2) + r"/(\d{4})(?:-[a-z0-9-]+)?\.zip", href):
            packages.setdefault(int(m.group(1)), []).append(href)
    history = fetch.get(HISTORY)

    editions, problems, warnings = [], [], []
    for year in sorted(YEARS, reverse=True):
        host = HOST[year]
        tasks = tasks_of(year)
        if len(tasks) != 6:
            warnings.append(f"{year}: {len(tasks)} tasks")
        # Check the hand-made links against the host page and the oj.uz codes against oj.uz.
        if year in CHECK_PAGES:
            base = CHECK_PAGES[year]
            found = {urljoin(base, h) for h in page_links(fetch.get(base))}
            for task in tasks:
                for kind in ("statement", "solution"):
                    url = task[kind]
                    if url and url.startswith(("https://ceoi20", "http://www.ceoi20", "https://www.ceoi20", "https://hsin", "https://ceoi.hsin")) and url not in found:
                        warnings.append(f"{year} {task['name']}: {kind} {url} is not linked from {base}")
        try:
            oj_page = fetch.get(f"{OJ}/problems/source/ceoi{year}")
        except Exception as exc:  # noqa: BLE001 - a missing page only loses judge links
            warnings.append(f"{year}: oj.uz page failed ({exc})")
            oj_page = ""
        oj_codes = set(re.findall(r'href="/problem/view/([^"]+)"', oj_page))
        for task in tasks:
            if task["oj"] and task["oj"] not in oj_codes:
                warnings.append(f"{year} {task['name']}: oj.uz code {task['oj']} not on the year page")
                task["oj"] = None
        for task in tasks:
            for kind in ("statement", "solution"):
                if task[kind] and any(b in task[kind] for b in BLOCKED):
                    raise SystemExit(f"{year} {task['name']}: blocked domain in {task[kind]}")

        number = 0
        for task in tasks:
            number += 1
            link = {
                "judge": f"{OJ}/problem/view/{task['oj']}" if task["oj"] else None,
                "statement": task["statement"],
                "solution": task["solution"],
            }
            problems.append(
                {
                    "id": f"ceoi-{year}-{number}",
                    "year": year,
                    "round": f"d{task['day']}",
                    "number": number,
                    "name": task["name"],
                    "links": {k: v for k, v in link.items() if v},
                    "mirrors": [{"judge": "oj.uz", "code": task["oj"]}] if task["oj"] else [],
                    "topics": [],
                }
            )
        pk = packages.get(year, [])
        if not pk:
            warnings.append(f"{year}: no package in the official archive")
        if str(year) not in history:
            warnings.append(f"{year}: not on the history page")
        edition_links = {"official": host.get("official"), "tests": pk[0] if len(pk) == 1 else None}
        if year == 2019:
            edition_links = {"problemset": pk[0] if pk else None}
        # oj.uz files the 2025 tasks under the wrong days, so its day pages are not linked for 2025.
        rounds = [
            {
                "id": f"d{d}",
                "label": f"Day {d}",
                "links": {} if year == 2025 else {"judge": f"{OJ}/problems/source/ceoi{year}day{d}"},
            }
            for d in (1, 2)
        ]
        edition = {
            "year": year,
            "label": f"CEOI {year}",
            "links": {k: v for k, v in edition_links.items() if v},
            "rounds": rounds,
        }
        if host.get("archived"):
            edition["archived"] = host["archived"]
        editions.append(edition)

    merge_topics(SERIES, problems)
    data = {
        "series": SERIES,
        "name": "Central European Olympiad in Informatics",
        "short": "CEOI",
        "retrieved": retrieved(SERIES),
        "note": (
            "Built by scripts/contests/build_ceoi.py from the official CEOI task archive (ceoi.elte.hu), the host site of "
            "each year and oj.uz. Practice tasks are left out. Task numbers run 1-6 over the two contest days. Links were "
            "checked by hand on 2026-12-04 and are re-checked against the fetched host pages. Editions with \"archived\": "
            "\"wayback\" link Wayback snapshots of a dead host: 2010 (statements and day 2 solutions; the Alliances "
            "statement is in the archive package), 2011 (the tasks-and-solutions booklet) and 2018 (statements and "
            "solution slides; the live host refuses scripts and could not be opened by hand either). The 2019 host domain "
            "now serves a spam site, so 2019 links only the official archive package (statements; no solutions were "
            "kept). 2025 statements and the two editorials (Highest, Boardgame Expo) come from the organizer's GitHub "
            "archive (asociatia-sepi/archive); oj.uz files the 2025 tasks under the wrong days, so its 2025 day pages "
            "are not linked. 2017 statements are zips of PDFs; 2020 solutions are zips (served as .bin) holding "
            "solution.pdf. The 2016 host's popeala-solution.pdf holds another task's solution and is not linked. "
            "No official solution text: 2010 day 1, 2019, 2023 Avoid, 2025 Lawnmower, Equalmex, Splits, Theseus. "
            "No difficulty column: CEOI publishes rankings, not per-task averages. Not on oj.uz: 2010 Alliances and "
            "Arithmetic Rectangle, 2012 Waste Recycling and Network, 2013 Splot and Watering, 2015 Calvinball "
            "Championship, Again, 2016 Trick, 2021 Stones. oj.uz runs 2013 Treasure and 2014 Question with a grader "
            "that differs from the contest."
        ),
        "sources": {"official": ARCHIVE, "hosts": HISTORY, "judge": f"{OJ}/problems/source/ceoi"},
        "difficulty": "none",
        "first": min(e["year"] for e in editions),
        "last": max(e["year"] for e in editions),
        "editions": editions,
        "problems": problems,
    }
    path = write(SERIES, data)
    print(f"wrote {path}: {len(editions)} contests, {len(problems)} tasks")
    for w in warnings:
        print("warning:", w)


def urljoin(base: str, href: str) -> str:
    from urllib.parse import urljoin as _join

    return _join(base, href)


if __name__ == "__main__":
    main()
