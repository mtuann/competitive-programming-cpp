#!/usr/bin/env python3
"""Build data/contests/voi.json: the VOI tasks (Vietnamese national olympiad in informatics) on VNOJ, 2005-2026.

VNOJ (oj.vnoi.info) and VNOI Wiki block automated access, so this builder never fetches them. It reads pages that
the teacher saved by hand into one folder (default ~/Downloads/VNOJ, or --saved DIR):

- "https-:oj.vnoi.info:problems:?search=VOI&page=N.html"   the VNOJ problem list searched for "VOI" (all pages):
                                                            code, name "VOI YY Bài N - Title", points, solvers,
                                                            editorial flag of every task
- "https-:oj.vnoi.info:contests:?search=VOI&page=N.html"   the VNOJ contest list: which voiYY_dayN contests exist
- "VOI YY Bài N - ... - VNOJ_ VNOI Online Judge.html"      single problem pages, when saved: their "Problem source"
                                                            names the day, and the side list names the day's tasks
- "Kỳ thi Học sinh giỏi Quốc gia YYYY - Ngày N - VNOJ_ VNOI Online Judge.html"
                                                            VNOJ day-contest pages (voiYY_dayN): the day's tasks
- "SPOJ.com - Problem CODE.html"                           VN SPOJ problem pages, when saved ("Nguồn bài: VOI15 day 2")
- "Tổng hợp các lời khuyên cho các kỳ thi _ VNOI Wiki.html" the wiki list of official tasks for 2011-2016 (a check)

Saved pages are untrusted data: they are only read as text with regular expressions, never executed. Run with
`python3 -I` so nothing is imported from the current folder:

    python3 -I scripts/contests/build_voi.py [--saved ~/Downloads/VNOJ]

Only rows named "VOI YY Bài N - Title" are VOI tasks; PVOI, VO (VNOI Online), VM (VNOI Marathon) and other rows of
the search are left out. Topics are not produced here; existing ones are kept (see common.merge_topics), and a task
without topics gets a "no_topic" reason.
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

VNOJ = "https://oj.vnoi.info"
NAME_RE = re.compile(r"^VOI (\d\d) -? ?Bài (\d+) - (.+)$")

# The same task under a second VNOJ code (a copy in a training contest). The canonical code is the voiYY_ one.
ALIASES = {"dp_advanced_p2_h": "voi21_bonus"}


# Days named by a VNOI Wiki article (read in the public wiki repository, revision ef6d2c0) for tasks with no saved
# VNOJ or VN SPOJ page. Checked by hand on 2026-12-03.
DAY_NOTES = {
    "reform": (1, "VNOI Wiki algo/graph-theory/Depth-First-Search-Tree (REFORM - VOI 2015 Day 1)"),
}

# From 2011 on, VOI has two days of three tasks (VNOI Wiki, "Tổng hợp các lời khuyên cho các kỳ thi": six official
# tasks a year for 2011-2016, "cả ba bài trong đề thi" in 180 minutes). Where no page names the day, tasks 1-3 are put
# in Day 1 and 4-6 in Day 2; every page that does name a day agrees with this. Before 2011 the format is not known
# (2006 task 1 is from "Bảng B", a division), so those years have one round.
FIRST_TWO_DAY_YEAR = 2011

# Why a task that a source mentions still has no topic (read on 2026-12-03). Other tasks get a default reason.
NO_TOPIC = {
    "voi26_camp": "VNOI Wiki lists it under simulated annealing (algo/search/hill-climbing-simulated-annealing); no page of this site teaches that",
    "voi22_matrix": "VNOI Wiki lists it under the improved prime sieve / Meissel-Lehmer (algo/algebra/prime_sieve); here that is only a reading section of Min_25 And Du Jiao",
    "voi23_whome": "VNOI Wiki lists it for bitmask DP for subtask 1 only (algo/dp/dp-bitmask); the full-score technique is not named",
    "voi21_comnet": "VNOI Wiki uses it only to show stress testing (algo/skill/sinh-test-new); the VNOJ editorial page was checked by hand (2026-12-03): code only or an error page, so no prose source",
    "treeline": "VNOI Wiki lists it only in the general exercise list of a combinatorics article (translate/he/Number-Theory-5); the VNOJ editorial page was checked by hand (2026-12-03): code only or an error page, so no prose source",
}

# English glosses of the Vietnamese titles, written for this site. They are not official titles: VOI publishes its
# statements in Vietnamese only.
GLOSS = {
    "qbsegpar": "Segment Partition",
    "qbfirewk": "Fireworks",
    "collect": "Collection",
    "steel": "Steel Mold",
    "qbselect": "Choose Cells",
    "qbbishop": "Bishop",
    "qbcirarc": "Critical Channel",
    "qbchange": "Table Transformation",
    "nkonearc": "Computer Network",
    "nkpath": "Path on a Grid",
    "nkmaxseq": "Longest Subsequence",
    "qbmseq": "Longest Non-Decreasing Subsequence",
    "qbmarket": "Lucky Supermarket",
    "qbrobot": "Firefighting Robot",
    "nksgame": "Game with Sequences",
    "nkjump": "Hopscotch",
    "nkgifts": "Tet Gifts",
    "linegame": "Game on a Number Tape",
    "stnode": "Critical s-t Nodes",
    "pagoda": "The Road up to Bai Dinh",
    "lnacs": "Longest Non-Adjacent Common Subsequence",
    "stable": "Stability",
    "taxid": "Tax ID Number",
    "bonus": "Reward",
    "colorec": "Four-Colored Rectangles",
    "treeline": "Row of Trees",
    "bwpoints": "Joining Black and White Points",
    "parigame": "Parity Game",
    "upgranet": "Network Upgrade",
    "ham12": "Hamming Distance",
    "travel12": "Travel Route",
    "move12": "Redeployment",
    "fibval": "Fibonacci Waltz",
    "robocon": "Robocon",
    "cross12": "Crossing the Bridge",
    "bonus13": "Reward",
    "message1": "Exchanging Information",
    "comnet": "Communication Network",
    "stmerge": "Merging Strings",
    "tours13": "Travel Routes",
    "organ": "Toy Production",
    "minroad": "The Pine and Bamboo Road",
    "lcs2x": "Longest Common Doubling Subsequence",
    "aznet": "Communication Network",
    "ballgmvn": "Game with Marbles",
    "qos": "Quality of Service",
    "jobset": "Choosing Jobs",
    "tfield": "Terraced Fields",
    "cryptkey": "Cipher Key",
    "reform": "Reform Plan",
    "mincut": "Cutting a Figure",
    "vodivide": "Sharing",
    "voitsort": "Permutation Tree",
    "seq198": "SEQ198",
    "vohaucan": "Logistics",
    "idcode": "Citizen ID Code",
    "rbull": "Gaur Farm",
    "voiexam": "Setting an Exam",
    "vodoncay": "Felling Trees",
    "voi17_virus": "Virus",
    "voi17_fibseq": "Fibonacci Sequence",
    "voi17_bgame": "Game",
    "voi17_metro": "Subway",
    "voi17_qpalin": "Palindromic Strings",
    "voi17_highway": "Highway",
    "voi18_robot": "Robot",
    "voi18_queue": "Cars Entering the Station",
    "voi18_blgame": "Box Game",
    "voi18_bonus": "Reward",
    "voi18_specone": "Special People",
    "voi18_sequence": "Almost Increasing Sequence",
    "voi19_solpin": "Solar Energy",
    "voi19_workout": "Workout",
    "voi19_aspal": "Super-Palindromic Numbers",
    "voi19_comstr": "String Compression",
    "voi19_robot": "Robot Testing",
    "voi19_efill": "Designing Power Lines",
    "voi20_bonus": "Reward",
    "voi20_bus": "Taking the Bus",
    "voi20_stars": "Constellations",
    "voi20_light": "Lighting Rig",
    "voi20_building": "Building",
    "voi20_equake": "Earthquake",
    "voi21_noel": "Giving Gifts",
    "voi21_comnet": "Communication Network",
    "voi21_or": "The OR Operation",
    "voi21_bonus": "Reward",
    "voi21_rmat": "Matrix Reduction",
    "voi21_teamup": "Forming Teams",
    "voi22_pair": "Choosing Pairs",
    "voi22_graph": "Graph Characteristic",
    "voi22_internet": "Internet Connection",
    "voi22_sseq": "Number Segments",
    "voi22_paint": "Drawing Software",
    "voi22_matrix": "Building a Matrix",
    "voi23_adn": "DNA Strand",
    "voi23_income": "Stable Income",
    "voi23_robot": "Minimum Energy",
    "voi23_whome": "Wooden House",
    "voi23_sdev": "Smart Devices",
    "voi23_food": "Growing Food",
    "voi24_three": "Three Power Lines",
    "voi24_impeval": "Improving Ratings",
    "voi24_fbuy": "Buying Farm Produce",
    "voi24_wpro": "Timber Production",
    "voi24_netw": "Message Network",
    "voi24_noel": "Christmas Eve Homework",
    "voi25_ship": "The Delivery Person",
    "voi25_roai": "Programming an AI Robot",
    "voi25_pnum": "Positive Integers",
    "voi25_cycle": "Circle",
    "voi25_tseq": "Two Sequences",
    "voi25_encode": "Encoding a Sequence",
    "voi26_light": "Row of Lights",
    "voi26_gift": "Christmas Gifts",
    "voi26_post": "Posts",
    "voi26_tet": "Year-End Party",
    "voi26_pine": "Pine Tree",
    "voi26_camp": "Camping",
}

NOTE = (
    "Built by scripts/contests/build_voi.py from VNOJ pages saved by hand (VNOJ blocks scripts): the problem list "
    "searched for VOI, the contest list, and a few single problem pages. Every task links to its VNOJ page, where it "
    "can be submitted; the original statements are in Vietnamese. VNOJ has six tasks a year from 2011 to 2026 and "
    "fewer for 2005 and 2007-2010; whether those years had more tasks could not be checked. Days: from 2011 on, tasks "
    "1-3 are Day 1 and tasks 4-6 Day 2; a saved VNOJ page, VN SPOJ page or note of this site confirms this for some "
    "tasks (day_source), the others follow the numbering. The editorial links are VNOJ editorials, not documents from "
    "the organizer. Titles are Vietnamese; gloss is an English gloss written for this site, not an official title. "
    "The difficulty column shows the VNOJ points of each task (higher = harder), a measure of practice on VNOJ, not a "
    "contest statistic."
)


def text(fragment: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fragment))).strip()


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="replace")


def parse_problem_list(pages: list[Path]) -> dict[str, dict]:
    """code -> {name, category, points, users, editorial} from the VNOJ problem list pages."""
    rows: dict[str, dict] = {}
    for path in pages:
        for tr in re.findall(r"<tr>(.*?)</tr>", read(path), re.S):
            code = re.search(r'class="problem-code">\s*<a href="[^"]*/problem/([a-z0-9_]+)"', tr)
            name = re.search(r'class="problem-name">(.*?)</td>', tr, re.S)
            if not code or not name:
                continue
            cell = lambda cls: (m := re.search(rf'class="{cls}">(.*?)</td>', tr, re.S)) and text(m.group(1)) or ""  # noqa: E731
            rows[code.group(1)] = {
                "name": text(name.group(1)),
                "category": cell("category"),
                "points": cell("p"),
                "users": cell("users"),
                "editorial": "has-editorial" in tr or ("editorial" in tr and "no-editorial" not in tr),
            }
    return rows


def parse_contests(pages: list[Path]) -> set[str]:
    """The voiYY_dayN contest codes on the contest list pages."""
    found: set[str] = set()
    for path in pages:
        found |= set(re.findall(r'href="(?:https://oj\.vnoi\.info)?/contest/(voi\d\d_day[12])"', read(path)))
    return found


def parse_problem_pages(pages: list[Path]) -> dict[str, tuple[int, str]]:
    """code -> (day, evidence) from saved VNOJ problem pages: the "Problem source" contest, or a "VOIyy day N" source
    line, and the day's task list next to it."""
    days: dict[str, tuple[int, str]] = {}
    for path in pages:
        page = read(path)
        own = re.search(r'href="(?:https://oj\.vnoi\.info)?/problem/([a-z0-9_]+)/(?:submit|rank|submissions)', page)
        if not own:
            continue
        code = own.group(1)
        src = re.search(r"Problem source:(.*?)Problem type", page, re.S)
        if not src:
            continue
        m = re.search(r"/contest/(voi\d\d)_day([12])", src.group(1))
        if m:
            day = int(m.group(2))
            evidence = f"VNOJ page of {code}: Problem source {m.group(1)}_day{day}"
            days[code] = (day, evidence)
            # The side list "Problems" of a contest problem names every task of that day.
            side = re.search(r'id="contest-problems-list">(.*?)</table>', page, re.S)
            for other in re.findall(r'/problem/([a-z0-9_]+)"', side.group(1) if side else ""):
                days.setdefault(other, (day, f"VNOJ page of {code}: task list of {m.group(1)}_day{day}"))
            continue
        m = re.search(r"VOI\s*\d\d\s*day\s*([12])", text(src.group(1)), re.I)
        if m:
            days[code] = (int(m.group(1)), f"VNOJ page of {code}: Problem source \"{text(src.group(1))}\"")
    return days


def saved_files(folder: Path, prefix: str, suffix: str = ".html") -> list[Path]:
    """Files of the folder whose name, in NFC form, starts with prefix (macOS stores names decomposed)."""
    return sorted(p for p in folder.iterdir() if unicodedata.normalize("NFC", p.name).startswith(prefix) and p.name.endswith(suffix))


def parse_contest_pages(pages: list[Path]) -> dict[str, tuple[int, str]]:
    """code -> (day, evidence) from saved VNOJ day-contest pages: the page's own voiYY_dayN code and its task links."""
    days: dict[str, tuple[int, str]] = {}
    for path in pages:
        page = read(path)
        own = sorted(set(re.findall(r"/contest/(voi\d\d_day([12]))\b", page)))
        if len(own) != 1:
            continue
        contest, day = own[0][0], int(own[0][1])
        for code in dict.fromkeys(re.findall(r'href="(?:https://oj\.vnoi\.info)?/problem/([a-z0-9_]+)"', page)):
            days[code] = (day, f"VNOJ contest page {contest} (task list)")
    return days


def parse_spoj_pages(pages: list[Path]) -> dict[str, tuple[int, str]]:
    """VN SPOJ code -> (day, evidence) from saved VN SPOJ problem pages whose source is a VOI day."""
    days: dict[str, tuple[int, str]] = {}
    for path in pages:
        page = text(read(path))
        code = re.search(r"Mã bài: ([A-Z0-9_]+)", page)
        # "VOI15 day 2", or "Đề thi học sinh giỏi quốc gia 2013-2014 ngày 2" (the school year of VOI 2014).
        src = re.search(r"Nguồn bài:\s*(VOI\s*\d\d\s*day\s*([12])|Đề thi học sinh giỏi quốc gia \d{4}-\d{4} ngày ([12]))", page, re.I)
        if code and src:
            day = int(src.group(2) or src.group(3))
            days[code.group(1)] = (day, f"VN SPOJ page of {code.group(1)}: Nguồn bài \"{src.group(1)}\"")
    return days


def parse_wiki_lists(page: Path | None) -> dict[int, list[str]]:
    """year -> VNOJ codes from the VNOI Wiki list of official tasks ("2016: SEQ198, VOHAUCAN, ...")."""
    if not page:
        return {}
    body = text(read(page))
    return {int(y): [c.strip().lower() for c in codes.split(",")] for y, codes in re.findall(r"\b(20\d\d): ((?:[A-Z0-9]+, ){5}[A-Z0-9]+)", body)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--saved", type=Path, default=Path.home() / "Downloads" / "VNOJ", help="folder with the saved pages")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    saved: Path = args.saved.expanduser()

    list_pages = sorted(saved.glob("https-:oj.vnoi.info:problems:?search=VOI&page=*.html"))
    contest_pages = sorted(saved.glob("https-:oj.vnoi.info:contests:?search=VOI&page=*.html"))
    if not list_pages:
        sys.exit(f"no saved problem list pages in {saved}")
    rows = parse_problem_list(list_pages)
    contests = parse_contests(contest_pages)
    contest_days = parse_contest_pages(saved_files(saved, "Kỳ thi Học sinh giỏi Quốc gia "))
    vnoj_days = parse_problem_pages([p for p in saved_files(saved, "VOI ") if p.name.endswith("VNOJ_ VNOI Online Judge.html")])
    spoj_days = parse_spoj_pages(saved_files(saved, "SPOJ.com - Problem "))
    wiki = parse_wiki_lists(next(iter(saved_files(saved, "Tổng hợp các lời khuyên cho các kỳ thi")), None))

    tasks: dict[tuple[int, int], dict] = {}
    warnings: list[str] = []
    for code, row in rows.items():
        m = NAME_RE.match(row["name"])
        if not m:
            continue
        if code in ALIASES:
            continue
        year, number, title = 2000 + int(m.group(1)), int(m.group(2)), m.group(3).strip()
        if (year, number) in tasks:
            warnings.append(f"{year} task {number}: two codes, {tasks[(year, number)]['code']} and {code}")
            continue
        tasks[(year, number)] = {"code": code, "title": title, **row}
    for alias, canonical in ALIASES.items():
        if alias in rows and canonical not in rows:
            warnings.append(f"alias {alias}: canonical {canonical} not in the list")

    # The wiki lists of 2011-2016 must name the same tasks as VNOJ.
    for year, codes in wiki.items():
        ours = {t["code"] for (y, _), t in tasks.items() if y == year}
        if set(codes) != ours:
            warnings.append(f"{year}: VNOI Wiki lists {sorted(codes)}, VNOJ has {sorted(ours)}")

    known = {t["code"] for t in tasks.values()}
    for code, (_, evidence) in sorted(contest_days.items()):
        if code not in known:
            warnings.append(f"{evidence} lists {code}, which is not a VOI task in the problem list")

    years = sorted({y for y, _ in tasks}, reverse=True)
    editions, problems = [], []
    for year in years:
        numbers = sorted(n for y, n in tasks if y == year)
        two_days = year >= FIRST_TWO_DAY_YEAR
        if two_days:
            rounds = []
            for day in (1, 2):
                contest = f"voi{year % 100:02d}_day{day}"
                rnd = {"id": f"d{day}", "label": f"Day {day}"}
                if contest in contests:
                    rnd["links"] = {"judge": f"{VNOJ}/contest/{contest}"}
                rounds.append(rnd)
        else:
            rounds = [{"id": "all", "label": "Contest"}]
        if numbers != list(range(1, len(numbers) + 1)):
            warnings.append(f"{year}: task numbers {numbers} have gaps")
        for number in numbers:
            t = tasks[(year, number)]
            code = t["code"]
            day, day_source = None, None
            for source in (contest_days.get(code), vnoj_days.get(code), spoj_days.get(code.upper()), DAY_NOTES.get(code)):
                if source:
                    day, day_source = source
                    break
            if two_days:
                by_number = 1 if number <= 3 else 2
                if day is not None and day != by_number:
                    warnings.append(f"{year} task {number} ({code}): {day_source} says Day {day}, numbering says Day {by_number}")
                if day is None:
                    day, day_source = by_number, "numbering (tasks 1-3 Day 1, 4-6 Day 2)"
            links = {"judge": f"{VNOJ}/problem/{code}"}
            if t["editorial"]:
                links["solution"] = f"{VNOJ}/problem/{code}/editorial"
            mirrors = [{"judge": "VNOJ", "code": code}]
            mirrors += [{"judge": "VNOJ", "code": a, "url": f"{VNOJ}/problem/{a}"} for a, c in ALIASES.items() if c == code and a in rows]
            if code.upper() in spoj_days:  # a saved VN SPOJ page names this VOI task
                mirrors.append({"judge": "VN SPOJ", "code": code.upper(), "url": f"https://vn.spoj.com/problems/{code.upper()}/"})
            if code not in GLOSS:
                warnings.append(f"{year} task {number} ({code}): no English gloss")
            p = {
                "id": f"voi-{year}-{number}",
                "year": year,
                "round": f"d{day}" if two_days else "all",
                "number": number,
                "name": t["title"],
                "gloss": GLOSS.get(code, ""),
                "links": links,
                "mirrors": mirrors,
                "vnoj": {
                    "code": code,
                    "points": float(t["points"]) if t["points"] else None,
                    "solvers": int(t["users"]) if t["users"].isdigit() else None,
                    "editorial": t["editorial"],
                    "category": t["category"],
                },
                "topics": [],
            }
            if p["vnoj"]["points"] is not None:
                # The archive's optional difficulty column (difficulty "vnoj-points"): VNOJ practice points only.
                p["difficulty"] = {"points": p["vnoj"]["points"]}
            if day_source:
                p["day_source"] = day_source
            aliases = [a for a, c in ALIASES.items() if c == code and a in rows]
            if aliases:
                p["aliases"] = aliases
            problems.append(p)
        editions.append({"year": year, "label": f"VOI {year}", "links": {}, "rounds": rounds})

    # Keep topics, analyses and hand-written no_topic reasons; a task that got topics loses its no_topic reason.
    old_path = DATA_DIR / "voi.json"
    old = {p["id"]: p for p in json.loads(old_path.read_text(encoding="utf-8"))["problems"]} if old_path.exists() else {}
    merge_topics("voi", problems)
    for p in problems:
        if p["topics"]:
            p.pop("no_topic", None)
            continue
        reason = NO_TOPIC.get(p["vnoj"]["code"]) or old.get(p["id"], {}).get("no_topic")
        if not reason:
            reason = "the VNOJ editorial page was checked by hand (2026-12-03): code only or an error page, so no prose source" if p["vnoj"]["editorial"] else "no editorial on VNOJ and no other named source yet"
        p["no_topic"] = reason

    data = {
        "series": "voi",
        "name": "Vietnam Olympiad in Informatics",
        "short": "VOI",
        "lang": "vi",
        "retrieved": retrieved("voi"),
        "note": NOTE,
        "sources": {"judge": f"{VNOJ}/problems/?search=VOI", "contests": f"{VNOJ}/contests/?search=VOI"},
        "difficulty": "vnoj-points",
        "first": min(years),
        "last": max(years),
        "editions": editions,
        "problems": problems,
    }
    path = write("voi", data)
    print(f"wrote {path.relative_to(path.parents[2])}: {len(editions)} years, {len(problems)} tasks")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
