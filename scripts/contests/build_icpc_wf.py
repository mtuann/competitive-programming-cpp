#!/usr/bin/env python3
"""Build data/contests/icpc-wf.json: the problems of the ICPC World Finals held from 2010 on, one row per problem.

Sources (all public, fetched politely and cached in .cache/contests/; PDFs are only read for their text):
- https://icpc.global/worldfinals/problems/<season>-ICPC-World-Finals/   official problem set PDF, judges' solution
  sketches and test data of a season (each file is checked to be served as PDF / ZIP before it is linked)
- https://worldfinals.icpc.global/problems/2025/finals/                  the 2025 problem set, one PDF per problem
- https://web.archive.org/                                               the 2010 and 2011 problem sets, and the final
  scoreboards that are no longer online (snapshots listed below, each checked to say "final" or "contest is over")
- https://open.kattis.com/problem-sources/<source>                        the Kattis judge page of every problem (by name)

Usage: python3 scripts/contests/build_icpc_wf.py [--refresh]
Topics are not produced here; existing ones are kept (see common.merge_topics).
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import CACHE_DIR, DELAY_SECONDS, USER_AGENT, Fetcher, add_rebuild_args, apply_rebuild_args, merge_topics, need_network, norm_name, retrieved, write  # noqa: E402

SERIES = "icpc-wf"
ICPC_FILES = "https://icpc.global/worldfinals/problems/{season}-ICPC-World-Finals/"
KATTIS = "https://open.kattis.com"
WAYBACK = "https://web.archive.org/web/"


def wb(stamp: str, url: str) -> str:
    """A Wayback Machine snapshot (the page a reader opens; fetch_url() gives the raw copy)."""
    return f"{WAYBACK}{stamp}/{url}"


def fetch_url(link: str) -> str:
    m = re.match(r"https://web\.archive\.org/web/(\d+)/(.*)", link)
    return f"{WAYBACK}{m.group(1)}id_/{m.group(2)}" if m else link


# One entry per World Finals. `season` is the year in the WF's own name (the ICPC file folders and Kattis use it),
# `year` the calendar year it was held. `key` makes ids unique when one calendar year held several WFs.
EDITIONS = [
    {"key": "2010", "year": 2010, "season": 2010, "nth": "34th", "host": "Harbin",
     "official": "https://icpc.global/community/results-2010",
     "statement": wb("20120531055502", "http://icpc.baylor.edu/ICPCWiki/attach/Problem%20Resources/2010WorldFinalProblemSet.pdf")},
    {"key": "2011", "year": 2011, "season": 2011, "nth": "35th", "host": "Orlando",
     "official": "https://icpc.global/community/results-2011",
     "statement": wb("20130418115900", "http://icpc.baylor.edu:80/download/worldfinals/problems/2011WorldFinalProblemSet.pdf")},
    {"key": "2012", "year": 2012, "season": 2012, "nth": "36th", "host": "Warsaw",
     "official": "https://icpc.global/community/results-2012",
     "kattis": ["International Collegiate Programming Contest (ACM-ICPC) World Finals 2012"],
     "scoreboard": wb("20120520124611", "http://icpc.baylor.edu:80/scoreboard/")},
    {"key": "2013", "year": 2013, "season": 2013, "nth": "37th", "host": "St. Petersburg",
     "official": "https://icpc.global/community/results-2013",
     "kattis": ["International Collegiate Programming Contest (ACM-ICPC) World Finals 2013"],
     "scoreboard": wb("20130705211610", "http://icpc.baylor.edu:80/scoreboard/")},
    {"key": "2014", "year": 2014, "season": 2014, "nth": "38th", "host": "Yekaterinburg",
     "official": "https://icpc.global/community/results-2014",
     "kattis": ["International Collegiate Programming Contest (ACM-ICPC) World Finals 2014"],
     "scoreboard": wb("20140703035847", "http://icpc.baylor.edu/scoreboard/")},
    {"key": "2015", "year": 2015, "season": 2015, "nth": "39th", "host": "Marrakech",
     "official": "https://icpc.global/community/results-2015",
     "kattis": ["International Collegiate Programming Contest (ACM-ICPC) World Finals 2015"],
     "scoreboard": wb("20150622000628", "http://icpc.baylor.edu:80/scoreboard/")},
    {"key": "2016", "year": 2016, "season": 2016, "nth": "40th", "host": "Phuket",
     "official": "https://icpc.global/community/results-2016",
     "kattis": ["International Collegiate Programming Contest (ACM-ICPC) World Finals 2016"],
     "scoreboard": wb("20160520132537", "https://icpc.baylor.edu/scoreboard/")},
    {"key": "2017", "year": 2017, "season": 2017, "nth": "41st", "host": "Rapid City",
     "official": "https://icpc.global/community/results-2017",
     "kattis": ["International Collegiate Programming Contest (ACM-ICPC) World Finals 2017"],
     "scoreboard": wb("20170530012616", "https://icpc.baylor.edu/scoreboard/")},
    {"key": "2018", "year": 2018, "season": 2018, "nth": "42nd", "host": "Beijing",
     "official": "https://icpc.global/community/results-2018",
     "kattis": ["International Collegiate Programming Contest (ACM-ICPC) World Finals 2018"],
     "scoreboard": wb("20180424212750", "https://icpc.baylor.edu/scoreboard/")},
    {"key": "2019", "year": 2019, "season": 2019, "nth": "43rd", "host": "Porto",
     "official": "https://icpc.global/community/results-2019",
     "kattis": ["ACM-ICPC World Finals 2019"],
     "scoreboard": wb("20190426014059", "https://icpc.baylor.edu/scoreboard/")},
    {"key": "2021", "year": 2021, "season": 2020, "nth": "44th", "host": "Moscow",
     "official": "https://worldfinals.icpc.global/2020/",
     "kattis": ["ICPC World Finals 2020"],
     "scoreboard": wb("20211016194525", "https://pc2.ecs.baylor.edu/scoreboard/")},
    {"key": "2022", "year": 2022, "season": 2021, "nth": "45th", "host": "Dhaka",
     "official": "https://worldfinals.icpc.global/2021/",
     "kattis": ["ICPC World Finals 2021"],
     "scoreboard": "https://image.icpc.global/wfscoreboard/index.html"},
    {"key": "2024a", "year": 2024, "season": 2022, "nth": "46th", "host": "Luxor", "round": "wf46",
     "kattis": ["ICPC World Finals 2022", "ICPC World Finals 2022 and 2023"],
     "scoreboard": "https://icpc.global/worldfinals/scoreboard/2023/scoreboards/46/index.html"},
    {"key": "2024b", "year": 2024, "season": 2023, "nth": "47th", "host": "Luxor", "round": "wf47",
     "kattis": ["ICPC World Finals 2023", "ICPC World Finals 2022 and 2023"],
     "scoreboard": "https://icpc.global/worldfinals/scoreboard/2023/scoreboards/47/index.html"},
    {"key": "2024c", "year": 2024, "season": 2024, "nth": "48th", "host": "Astana", "round": "wf48",
     "official": "https://worldfinals.icpc.global/2024/",
     "kattis": ["ICPC World Finals 2024"],
     # The snapshot read for the final check and the solved counts; readers get a later snapshot of the same final
     # board (the first one stopped loading in the Wayback Machine; found by scripts/check_external_links.py).
     "scoreboard": wb("20241004062117", "https://scoreboard.icpc.global/2024/scoreboard/?static=1&_=1726743661231"),
     "scoreboard_link": wb("20250225155243", "https://scoreboard.icpc.global/2024/scoreboard/")},
    {"key": "2025", "year": 2025, "season": 2025, "nth": "49th", "host": "Baku",
     "official": "https://worldfinals.icpc.global/2025/",
     "kattis": ["ICPC World Finals 2025"],
     "problems_page": "https://worldfinals.icpc.global/problems/2025/finals/",
     "statement": "https://worldfinals.icpc.global/problems/2025/finals/problems/problemset.pdf",
     "scoreboard": "https://worldfinals.icpc.global/scoreboard/2025/finals/"},
]

# Titles that are not text in the statement PDF. 2010 J: the title is drawn as an image (read from the rendered
# page). 2013 H: the Cyrillic title comes out of the PDF as control characters; the name is Kattis's.
NAME_FIXES = {("2010", "J"): "Sharing Chocolate", ("2013", "H"): "Матрёшка"}

# Judges' solution sketches on the site of judge Per Austrin, for seasons whose sketches ICPC does not host.
# They call themselves an unofficial analysis, so they are linked as "sketches", not as "solutions".
SKETCHES = "https://per.austrin.se/icpc/finals{season}solutions.pdf"


def cache_path(url: str, ext: str) -> Path:
    return CACHE_DIR / f"{hashlib.sha256(url.encode()).hexdigest()[:24]}.{ext}"


def head(url: str, refresh: bool) -> tuple[int, str]:
    """Status and content type of a URL (HEAD, redirects followed), cached. 0 when the request fails."""
    path = cache_path(url, "head.json")
    if path.exists() and not refresh:
        d = json.loads(path.read_text())
        return d["status"], d["type"]
    need_network(url)
    request = urllib.request.Request(url, method="HEAD", headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            status, ctype = response.status, response.headers.get("Content-Type", "")
    except urllib.error.HTTPError as exc:
        status, ctype = exc.code, ""
    except OSError:
        status, ctype = 0, ""
    path.write_text(json.dumps({"status": status, "type": ctype}))
    time.sleep(DELAY_SECONDS)
    return status, ctype


def served_as(url: str, kind: str, refresh: bool) -> str | None:
    """The URL if it is served with a content type containing `kind` (an SPA answers 200 text/html for anything)."""
    status, ctype = head(url, refresh)
    return url if status == 200 and kind in ctype else None


def get_bytes(url: str, refresh: bool) -> bytes:
    path = cache_path(url, "bin")
    if path.exists() and not refresh:
        return path.read_bytes()
    need_network(url)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=120) as response:
        body = response.read()
    path.write_bytes(body)
    time.sleep(DELAY_SECONDS)
    return body


def pdf_pages(data: bytes) -> list[str]:
    """Text of every page. PyMuPDF if installed, else pypdf (pip install pymupdf / pypdf)."""
    try:
        import fitz  # PyMuPDF

        return [page.get_text() for page in fitz.open(stream=data, filetype="pdf")]
    except ImportError:
        import io

        import pypdf

        return [page.extract_text() or "" for page in pypdf.PdfReader(io.BytesIO(data)).pages]


def clean(name: str) -> str:
    name = unicodedata.normalize("NFKC", name).replace("’", "'").replace("‘", "'")
    return re.sub(r"\s+", " ", name).strip()


def problem_titles(pages: list[str]) -> dict[str, str | None]:
    """Letter -> title from the "Problem X" header at the top of each statement page (None if not text)."""
    titles: dict[str, str | None] = {}
    for text in pages:
        m = re.match(r"\s*(?:[^\n]*\n\s*){0,8}?Problem ([A-Z])\s*\n\s*([^\n]*)", text)
        if not m or m.group(1) in titles:
            continue
        title = clean(m.group(2))
        titles[m.group(1)] = title if title and title.isprintable() and not title.startswith("Problem ID") else None
    return titles


def cells_of(row: str) -> list[str]:
    return re.findall(r"<td\b.*?(?=<td\b|</tr>|$)", row, re.S)


def cell_text(cell: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", " ", cell)).strip()


SOLVED = re.compile(r"""class\s*=\s*["'][^"']*\b(?:solved|solvedfirst|score_correct|yes|firstYes)\b""")


def parse_scoreboard(page: str) -> tuple[list[str], dict[str, int], int, str]:
    """(letters, letter -> teams that solved it, teams, error). Works for the Baylor (2012-2017), DOMjudge and PC^2
    scoreboards: a team row has the solved count and penalty time just before the problem cells. The counts are
    checked against the solved column of every team."""
    page = re.sub(r'src="data:[^"]*"', "", page)
    for table in re.split(r"(?i)<table\b", page)[1:]:
        rows = re.findall(r"(?is)<tr\b.*?(?:</tr>|(?=<tr\b))", table)
        for hrow in rows[:3]:
            letters = [t for t in (cell_text(c) for c in re.findall(r"(?is)<th\b.*?</th>", hrow)) if re.fullmatch(r"[A-Z]", t)]
            if len(letters) >= 8:
                break
        else:
            continue
        n = len(letters)
        solved = dict.fromkeys(letters, 0)
        teams = total = 0
        for row in rows:
            cells = cells_of(row)
            if len(cells) < n + 2:
                continue
            if re.fullmatch(r"\d+/\d+", cell_text(cells[-1])):  # PC^2 adds a "Total att/solv" column
                cells = cells[:-1]
            probs, slv, tm = cells[-n:], cell_text(cells[-n - 2]), cell_text(cells[-n - 1])
            if not (slv.isdigit() and tm.isdigit()):
                continue
            teams += 1
            total += int(slv)
            for letter, cell in zip(letters, probs):
                if SOLVED.search(cell) or re.fullmatch(r"\d+/\d+", cell_text(cell)):
                    solved[letter] += 1
        if teams == 0:
            continue
        err = "" if sum(solved.values()) == total else f"cells give {sum(solved.values())} solves, teams' column {total}"
        return letters, solved, teams, err
    return [], {}, 0, "no scoreboard table found"


def is_final(page: str) -> bool:
    """The scoreboard is the final one: it says so ("final standings", PC^2 "Final Scoreboard"), or (Baylor 2015-2017)
    its header script reports the elapsed time past the contest length; and nothing on it mentions a freeze."""
    if re.search(r"(?i)frozen", page):
        return False
    if re.search(r"(?i)final standings|final scoreboard", page):
        return True
    m = re.search(r"updateContestHeader\(true, (\d+), (\d+)", page)
    return bool(m and int(m.group(1)) >= int(m.group(2)))


def kattis_problems(fetch: Fetcher, sources: list[str]) -> dict[str, tuple[str, str]]:
    """norm(name) -> (slug, name) of the problems of the given Kattis problem sources."""
    found: dict[str, tuple[str, str]] = {}
    for source in sources:
        page = fetch.get(f"{KATTIS}/problem-sources/{urllib.parse.quote(source)}")
        for slug, name in re.findall(r'href="/problems/([a-z0-9]+)"[^>]*>\s*([^<]+?)\s*<', page):
            found[norm_name(clean(html.unescape(name)))] = (slug, clean(html.unescape(name)))
    return found


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refresh", action="store_true")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)

    editions, problems, warnings = [], [], []
    for ed in EDITIONS:
        key, season = ed["key"], ed["season"]
        folder = ICPC_FILES.format(season=season)
        statement = ed.get("statement") or served_as(folder + f"icpc{season}.pdf", "pdf", args.refresh)
        solutions = served_as(folder + f"finals{season}solutions.pdf", "pdf", args.refresh)
        sketches = None if solutions else served_as(SKETCHES.format(season=season), "pdf", args.refresh)
        tests = served_as(folder + f"icpc{season}data.zip", "zip", args.refresh)

        titles = problem_titles(pdf_pages(get_bytes(fetch_url(statement), args.refresh))) if statement else {}
        for (k, letter), name in NAME_FIXES.items():
            if k == key:
                titles[letter] = name
        per_problem: dict[str, str] = {}
        if ed.get("problems_page"):
            for href in re.findall(r'href="(problems/([A-Z])-[^"]+\.pdf)"', fetch.get(ed["problems_page"])):
                per_problem[href[1]] = urllib.parse.urljoin(ed["problems_page"], href[0])

        letters, solved, teams = [], {}, 0
        if ed.get("scoreboard"):
            page = fetch.get(fetch_url(ed["scoreboard"]))
            if not is_final(page):
                warnings.append(f"{key}: scoreboard does not say it is final; difficulty left out")
            else:
                letters, solved, teams, err = parse_scoreboard(page)
                if err:
                    warnings.append(f"{key}: scoreboard check failed ({err}); difficulty left out")
                    solved = {}
                elif sorted(letters) != sorted(titles):
                    warnings.append(f"{key}: scoreboard letters {letters} differ from the statement letters {sorted(titles)}")
                    solved = {}

        kattis = kattis_problems(fetch, ed.get("kattis", []))
        round_id = ed.get("round", "d1")
        for number, letter in enumerate(sorted(titles), 1):
            name = titles[letter]
            if not name:
                warnings.append(f"{key} {letter}: no title in the statement PDF; problem left out")
                continue
            match = kattis.get(norm_name(name))
            if match is None and kattis:
                warnings.append(f"{key} {letter} {name!r}: no Kattis problem with this name")
            links = {
                "judge": f"{KATTIS}/problems/{match[0]}" if match else None,
                "statement": per_problem.get(letter, statement),
            }
            row = {
                "id": f"{SERIES}-{key}-{letter.lower()}",
                "year": ed["year"],
                "round": round_id,
                "number": number,
                "letter": letter,
                "name": name,
                "links": {k: v for k, v in links.items() if v},
                "mirrors": [{"judge": "kattis", "code": match[0]}] if match else [],
            }
            if letter in solved:
                row["difficulty"] = {"solved": solved[letter], "teams": teams}
            row["topics"] = []
            problems.append(row)

        edition_links = {
            "official": ed.get("official"),
            "solutions": solutions,
            "sketches": sketches,
            "tests": tests,
            "scoreboard": ed.get("scoreboard_link") or ed.get("scoreboard"),
        }
        editions.append(
            {
                "year": ed["year"],
                "key": key,
                # The official name uses the season; when the contest was held later, say so.
                "label": f"WF {season} ({ed['nth']}, {ed['host']})"
                + (f", held {ed['year']}" if season != ed["year"] else ""),
                "season": season,
                "links": {k: v for k, v in edition_links.items() if v},
                "rounds": [{"id": round_id, "label": "Contest"}],
            }
        )

    merge_topics(SERIES, problems)
    data = {
        "series": SERIES,
        "name": "ICPC World Finals",
        "short": "ICPC WF",
        "retrieved": retrieved(SERIES),
        "note": (
            "Built by scripts/contests/build_icpc_wf.py from the official problem sets, solution sketches and test data on "
            "icpc.global and worldfinals.icpc.global, the final scoreboards and Kattis. One edition per World Finals; "
            "`year` is the calendar year it was held and `season` the year in its name (the 44th, WF 2020, was held in "
            "Moscow in October 2021; the 45th, WF 2021, in Dhaka in November 2022; the 46th and 47th, WF 2022 and 2023, "
            "together in Luxor in April 2024; the 48th, WF 2024, in Astana in September 2024). The three WFs of 2024 "
            "get the keys 2024a/2024b/2024c (ids icpc-wf-2024a-…) and the round ids wf46/wf47/wf48, so that a "
            "(year, round) pair names one contest; every other edition has the round d1. The 46th and 47th shared five "
            "problems, which appear in both. The 46th set is lettered P-Z; `number` is the position in the set. "
            "Difficulty is the number of teams that solved the problem on the official final scoreboard, out of all "
            "teams on it; the scoreboards of 2012-2019, of the 44th and of the 48th are no longer online and were read "
            "from Wayback Machine snapshots (the `scoreboard` link). No final scoreboard of 2010 or 2011 was found, so "
            "those problems have no difficulty. The 2010 and 2011 problem sets are Wayback copies of the official "
            "PDFs, and those two years are not on Kattis. `solutions` is the judges' solution sketches where ICPC "
            "hosts them; `sketches` is the same kind of document from judge Per Austrin's site, which calls itself "
            "an unofficial analysis. No official page was found for the 46th and 47th. Topics are added later from "
            "the solution sketches; see the contest-archive rules on the page."
        ),
        "sources": {
            "problems": "https://icpc.global/worldfinals/problems/",
            "judge": f"{KATTIS}/problem-sources",
            "archive": "https://web.archive.org/",
        },
        "difficulty": "teams-solved",
        "first": min(e["year"] for e in editions),
        "last": max(e["year"] for e in editions),
        "editions": sorted(editions, key=lambda e: e["key"], reverse=True),
        "problems": problems,
    }
    path = write(SERIES, data)
    print(f"wrote {path.relative_to(path.parents[2])}: {len(editions)} World Finals, {len(problems)} problems")
    for e in data["editions"]:
        rows = [p for p in problems if p["id"].startswith(f"{SERIES}-{e['key']}-")]
        print(f"  {e['label']}: {len(rows)} problems, links {sorted(e['links'])}, "
              f"kattis {sum(1 for p in rows if 'judge' in p['links'])}, difficulty {sum(1 for p in rows if 'difficulty' in p)}")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
