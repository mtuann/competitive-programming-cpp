#!/usr/bin/env python3
"""Build data/contests/apc.json: the ICPC Asia Pacific Championship problems of every year, one row per problem.

Sources (all public, fetched politely and cached in .cache/contests/):
- https://github.com/icpc-apac-org/icpc-apc-problem-archive    official archive: letters, statements, test data
- https://icpc.jp/apac/<season>/                               ICPC Asia Pacific council page of each season: problem
                                                               set, analysis and final scoreboard (fileserv.icpc.jp)
- https://fileserv.icpc.jp/championship<year>/standings.html   official DOMjudge scoreboard: names, teams that solved
- https://codeforces.com/api/contest.list                      the official live online mirror of each year (judge)

Usage: python3 scripts/contests/build_apc.py [--refresh]
Topics are not produced here; existing ones are kept (see common.merge_topics).
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from common import Fetcher, add_rebuild_args, apply_rebuild_args, merge_topics, norm_name, retrieved, write  # noqa: E402

REPO = "icpc-apac-org/icpc-apc-problem-archive"
BRANCH = "master"
TREE = f"https://api.github.com/repos/{REPO}/git/trees/{BRANCH}?recursive=1"
GH = f"https://github.com/{REPO}"
COUNCIL = "https://icpc.jp/apac"
CF = "https://codeforces.com"
CF_LIST = f"{CF}/api/contest.list?gym=false"


def season(year: int) -> str:
    """The championship of year Y ends the season (Y-1)-(Y): 2024 -> '2023-24'."""
    return f"{year - 1}-{year % 100:02d}"


def archive(tree: dict) -> dict[int, dict]:
    """year -> {"letters": {letter: (dir, statement path or None)}, "dir": contest dir} from the archive's git tree."""
    out: dict[int, dict] = {}
    paths = [t["path"] for t in tree["tree"]]
    for path in paths:
        m = re.fullmatch(r"(\d{4})/contest/([A-Z])-([^/]+)", path)
        if m:
            year = int(m.group(1))
            out.setdefault(year, {"dir": f"{year}/contest", "letters": {}})["letters"][m.group(2)] = (path, None)
    for path in paths:
        m = re.fullmatch(r"(\d{4})/contest/([A-Z])-[^/]+/(?:problem_statement|statement)/(problem(?:\.en)?\.pdf)", path)
        if m and int(m.group(1)) in out:
            letters = out[int(m.group(1))]["letters"]
            folder, current = letters[m.group(2)]
            if current is None or m.group(3) == "problem.en.pdf":
                letters[m.group(2)] = (folder, path)
    return out


def council_files(page: str, year: int) -> dict[str, str]:
    """problemset / analysis / standings links of one championship on the council season page."""
    files = set(re.findall(rf'href="(https://fileserv\.icpc\.jp/championship{year}/[^"]+)"', page))
    out: dict[str, str] = {}
    for url in sorted(files):
        name = url.rsplit("/", 1)[1]
        if "rehearsal" in name:
            continue
        if name == "standings.html":
            out["standings"] = url
        elif name.endswith(".pdf") and "analysis" in name:
            out["solutions"] = url
        elif name in ("tasks.pdf", "problemset.pdf"):
            out["problemset"] = url
    return out


def scoreboard(page: str) -> tuple[list[str], list[int], int]:
    """Problem names (in letter order), teams that solved each one, and the number of teams, from a static DOMjudge
    scoreboard. A team counts once per problem: its cell is 'score_correct'."""
    names = [html.unescape(n) for n in re.findall(r'<th title="problem ([^"]*)"', page)]
    body = page.split('title="Summary"', 1)[0]
    rows = re.findall(r'<tr[^>]*id="team:[^"]*"[^>]*>(.*?)</tr>', body, re.S)
    solved = [0] * len(names)
    for row in rows:
        cells = re.findall(r'<td class="score_cell"[^>]*>(.*?)</td>', row, re.S)
        for i, cell in enumerate(cells[: len(names)]):
            if "score_correct" in cell:
                solved[i] += 1
    return names, solved, len(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refresh", action="store_true")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)

    years = archive(json.loads(fetch.get(TREE)))
    mirrors: dict[int, int] = {}
    for c in json.loads(fetch.get(CF_LIST))["result"]:
        m = re.match(r"(\d{4}) ICPC Asia Pacific Championship - Online Mirror", c["name"])
        if m and c.get("phase") == "FINISHED":
            mirrors[int(m.group(1))] = c["id"]

    editions, problems, warnings = [], [], []
    have_scoreboard = []
    for year in sorted(years, reverse=True):
        letters = years[year]["letters"]
        official = f"{COUNCIL}/{season(year)}/"
        try:
            files = council_files(fetch.get(official), year)
        except Exception as exc:  # noqa: BLE001 - a missing council page only loses those links
            warnings.append(f"{year}: council page failed ({exc})")
            files, official = {}, None

        names: list[str] = []
        solved: list[int] = []
        teams = 0
        if "standings" in files:
            names, solved, teams = scoreboard(fetch.get(files["standings"]))
            if len(names) != len(letters):
                warnings.append(f"{year}: scoreboard has {len(names)} problems, archive {len(letters)}")
                names, solved, teams = [], [], 0
        if teams:
            have_scoreboard.append(year)
        else:
            warnings.append(f"{year}: no usable scoreboard, difficulty left out")

        cf_names: dict[str, str] = {}
        cid = mirrors.get(year)
        if cid:
            standings = json.loads(fetch.get(f"{CF}/api/contest.standings?contestId={cid}"))
            cf_names = {p["index"]: p["name"] for p in standings["result"]["problems"]}
        else:
            warnings.append(f"{year}: no Codeforces mirror found")

        for i, letter in enumerate(sorted(letters)):
            folder, statement = letters[letter]
            name = names[i] if names else cf_names.get(letter)
            if not name:
                warnings.append(f"{year} {letter}: no name")
                continue
            judge = None
            if letter in cf_names:
                if norm_name(cf_names[letter]) == norm_name(name):
                    judge = f"{CF}/contest/{cid}/problem/{letter}"
                else:
                    warnings.append(f"{year} {letter}: Codeforces name {cf_names[letter]!r} differs from {name!r}")
            links = {"judge": judge, "statement": f"{GH}/blob/{BRANCH}/{statement}" if statement else None}
            row = {
                "id": f"apc-{year}-{letter.lower()}",
                "year": year,
                "round": "d1",
                "number": i + 1,
                "letter": letter,
                "name": name,
                "links": {k: v for k, v in links.items() if v},
                "mirrors": [{"judge": "codeforces", "code": f"{cid}{letter}"}] if judge else [],
            }
            if teams:
                row["difficulty"] = {"solved": solved[i], "teams": teams}
            row["topics"] = []
            problems.append(row)

        edition_links = {
            "official": official,
            "solutions": files.get("solutions"),
            "tests": f"{GH}/tree/{BRANCH}/{years[year]['dir']}",
            "problemset": files.get("problemset"),
            "standings": files.get("standings"),
        }
        editions.append(
            {
                "year": year,
                "label": f"APC {year}",
                "links": {k: v for k, v in edition_links.items() if v},
                "rounds": [
                    {
                        "id": "d1",
                        "label": "Contest",
                        "links": {"judge": f"{CF}/contest/{cid}"} if cid else {},
                    }
                ],
            }
        )

    merge_topics("apc", problems)
    data = {
        "series": "apc",
        "name": "ICPC Asia Pacific Championship",
        "short": "APC",
        "retrieved": retrieved("apc"),
        "note": (
            "Built by scripts/contests/build_apc.py from the official problem archive (icpc-apac-org on GitHub), the "
            "ICPC Asia Pacific council pages on icpc.jp (problem set, analysis, scoreboard) and the official live "
            "mirrors on Codeforces, where every problem can be submitted. Difficulty is the number of teams that "
            "solved the problem on the official DOMjudge scoreboard published on fileserv.icpc.jp (the 2024 and "
            "2025 pages carry DOMjudge's 'preliminary results - not final' label, but they are the unfrozen final "
            "standings the council archived). The 2024 contest was held in Hanoi, the 2025 one in Singapore."
        ),
        "sources": {"archive": GH, "official": f"{COUNCIL}/", "judge": f"{CF}/contests"},
        "difficulty": "teams-solved" if have_scoreboard else "none",
        "first": min(e["year"] for e in editions),
        "last": max(e["year"] for e in editions),
        "editions": editions,
        "problems": problems,
    }
    path = write("apc", data)
    print(f"wrote {path.relative_to(path.parents[2])}: {len(editions)} years, {len(problems)} problems")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
