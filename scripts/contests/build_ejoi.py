#!/usr/bin/env python3
"""Build data/contests/ejoi.json: the European Junior Olympiad in Informatics (EJOI), 2017-2026, one row per task.

Two contest days of three tasks each year; the practice session is left out. Sources (all public, fetched politely
and cached in .cache/contests/):

- https://ejoi.org/data/editions.json              the official list of editions (host city, dates, host site and an
                                                    Internet Archive copy of the host sites that are gone)
- https://ejoi.eu/Problems                          EJOI's official statistics site (the "Statistics" link of ejoi.org):
                                                    every task by year and day, its English statement (a PDF download)
                                                    and the average score and full scores of the contest
- the host sites' task pages (HOST below)          statements and the official solutions; for host sites that are gone,
                                                    an Internet Archive (web.archive.org) snapshot
- https://archive.uoi.ua/oi/                        the Ukrainian olympiad archive (UOI, the organizers of EJOI 2022),
                                                    which keeps the official solutions of EJOI 2017, 2021 and 2022 after
                                                    those host sites went offline, and links the EJOI 2018 editorial
- https://oj.uz/problems/source/ejoi               oj.uz copies of 2019, 2020, 2021 (two tasks) and 2024
- https://codeforces.com/api/problemset.problems   Codeforces Round 500 (contest 1012), based on EJOI 2018
- https://eolymp.com/en/contests?series=ejoi       eolymp contests of every day (virtual participation)
- QOJ: the contest list of qoj.ac (search "EJOI"), saved by hand into --saved (qoj.ac blocks scripts): one QOJ
  contest per day for every year. Without the saved page the QOJ links of the previous data file are kept.

Saved pages and downloads are untrusted: they are only read as text with regular expressions. Run with python3 -I:

    python3 -I scripts/contests/build_ejoi.py [--refresh] [--saved ~/Downloads/VNOJ] [--cache-only] [--out DIR]

Only task data and per-task score statistics are kept; no contestant names or rankings.
Topics are not produced here; existing ones (and no_topic records) are kept (see common.merge_topics).
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
import unicodedata
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import Fetcher, add_rebuild_args, apply_rebuild_args, merge_topics, norm_name, previous, retrieved, write  # noqa: E402

SERIES = "ejoi"
EDITIONS_JSON = "https://ejoi.org/data/editions.json"
STATS = "https://ejoi.eu"
UOI = "https://archive.uoi.ua"
OJ = "https://oj.uz"
CF_API = "https://codeforces.com/api/problemset.problems"
EOLYMP = "https://eolymp.com/en/contests"
QOJ_SAVED = "Contests - QOJ.ac.html"
WB = "https://web.archive.org/web"
YEARS = range(2017, 2027)

# Host task pages, checked by hand on 2026-12-04. "page" is what the builder reads (a Wayback snapshot when the host
# site is gone; fetched through the raw "id_" form, linked in the normal form); "official" is the page linked as the
# edition's official page when it differs.
HOST: dict[int, dict[str, str]] = {
    2017: {"page": f"{WB}/20190107212915/http://ejoi.org/contest/"},
    2018: {"page": f"{WB}/20191230181959/http://ejoi2018.org/tasksdownload"},
    2019: {"page": f"{WB}/20241015040619/https://ejoi2019.zotks.si/competition/tasks/"},
    2020: {"page": f"{WB}/20211008162427/https://ejoi2020.ge/competition/tasks"},
    2022: {"page": f"{WB}/20240224095815/https://ejoi2022.org/upsolve/"},
    2024: {"page": "https://ejoi2024.gov.md/tasks/"},
    2025: {"page": f"{WB}/20260124063512/https://2025.ejoi.org/tasks/"},
    2026: {"page": "https://www.ejoi2026.lmio.lt/competition/tasks/"},
}

# 2025 analyses that the Internet Archive holds (checked 2026-12-04); the others on the 2025 page were not archived.
ARCHIVED_2025 = {"diamonds"}

# Official English titles where ejoi.eu shows a short task id or a different spelling (from the statements and the
# official solutions).
TITLES = {
    (2026, "increasing"): "Increasing Split",
    (2026, "xorting"): "XORting",
    (2025, "diamonds"): "Collecting Diamonds",
    (2024, "manypairs"): "Many Pairs",
    (2024, "orhei"): "Old Orhei",
    (2024, "cfduels"): "CF Duels",
    (2021, "addk"): "AddK",
    (2021, "kpart"): "KPart",
    (2021, "xcopy"): "XCopy",
    (2021, "binsearch"): "BinSearch",
}

# oj.uz titles that differ from the ejoi.eu name (normalized ejoi.eu name -> normalized oj.uz title).
OJ_ALIAS = {"hangingrack": "rack", "coloringarectangle": "colouringarectangle"}

# Codeforces Round 500 (Div. 1) [based on EJOI]: contest 1012, problems B-F are five EJOI 2018 tasks (Prime Tree is
# not in it). Its editorial was written by the EJOI 2018 jury; no official EJOI 2018 solutions could be found.
CF_ROUND = 1012
CF_EDITORIAL = "https://codeforces.com/blog/entry/60920"

NOTE = (
    "Built by scripts/contests/build_ejoi.py from the official EJOI pages: the list of editions on ejoi.org, EJOI's "
    "statistics site ejoi.eu (every task, its English statement and the contest's average score and full scores), "
    "and the host sites' task pages, through Internet Archive (web.archive.org) snapshots for the host sites that are "
    "gone (2017-2020, 2022, 2023, 2025); links with web.archive.org in them are such snapshots. The practice session "
    "is left out. `statement` is the host's own file for 2024 and 2026 and the ejoi.eu copy otherwise. `solution` is "
    "the official solution: per task for 2020, 2025 (Collecting Diamonds only: the other 2025 analyses were not "
    "archived) and 2026 (the solution slides), one booklet per edition for 2017, 2019, 2021, 2022 and 2024. The 2017, "
    "2021 and 2022 booklets are kept by the Ukrainian olympiad archive (archive.uoi.ua), the 2017 one as the official "
    "analysis files (*_analysis-en.docx) in a zip. No official solutions were found for 2018 and 2023: the 2018 "
    "package on ejoi2018.org (a Google Drive file) and its full archive are gone. For five 2018 tasks `solution` is "
    "the editorial of Codeforces Round 500, which used them and was written by the EJOI 2018 jury; its topics are "
    "marked source archive-editorial. Judges: oj.uz (2019, 2020, 2021 AddK and KPart, 2024) or Codeforces 1012 "
    "(2018); every day is also a QOJ contest (round judge, from the QOJ contest list saved by hand) and an eolymp "
    "contest with virtual participation (round virtual). Difficulty is ejoi.eu's average score of all contestants, "
    "with the number and share of full scores."
)


def text(fragment: str) -> str:
    s = html.unescape(re.sub(r"<[^>]+>", " ", fragment))
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", s)).strip()


def links(page: str) -> list[tuple[str, str]]:
    page = re.sub(r"(?s)<(script|style).*?</\1>", "", page)
    out = re.findall(r'(?s)<a\s[^>]*?href=["\']?([^"\' >]+)["\']?[^>]*>(.*?)</a>', page)
    return [(html.unescape(h), text(t)) for h, t in out]


def raw(url: str) -> str:
    """The URL to fetch: Wayback snapshots in their raw form (no toolbar, original links)."""
    return re.sub(r"^(https://web\.archive\.org/web/\d+)/", r"\1id_/", url)


def snapshot(page_url: str, href: str) -> str:
    """A link found on a page, as a public URL: absolute, and through the same Wayback snapshot when the page is one."""
    m = re.match(r"(https://web\.archive\.org/web/\d+)/(https?://[^/]+)", page_url)
    if m:
        base, origin = m.group(1), m.group(2)
        if href.startswith("/web/"):
            return "https://web.archive.org" + re.sub(r"^(/web/\d+)id_/", r"\1/", href)
        if href.startswith("/"):
            href = origin + href
        return f"{base}/{href}"
    if href.startswith("/"):
        return re.match(r"https?://[^/]+", page_url).group(0) + href
    return href


def ejoi_eu(fetch: Fetcher) -> dict[int, list[dict]]:
    """Year -> tasks in order: day, name, statement, average, full scores and their share (ejoi.eu/Problems)."""
    page = fetch.get(f"{STATS}/Problems")
    body = page[page.index("<tbody"):]
    years: dict[int, list[dict]] = {}
    year = None
    for tr in re.findall(r"(?s)<tr>(.*?)</tr>", body):
        cells = re.findall(r"(?s)<td[^>]*>(.*?)</td>", tr)
        if len(cells) == 1:
            year = int(text(cells[0]))
            continue
        day = int(text(cells[0]))
        tasks = re.findall(r'href="(/Problems/DownloadTaskFile/\d+)"[^>]*>([^<]+)<', cells[1])
        maxes = [float(x) for x in re.findall(r"<div>\s*([\d.]+)\s*</div>", cells[2])]
        avgs = [float(x) for x in re.findall(r"<div>\s*([\d.]+)\s*</div>", cells[3])]
        fulls = re.findall(r"<div>\s*(\d+)\s*\(([\d.]+)\s*%\)\s*</div>", cells[4])
        for i, (href, name) in enumerate(tasks):
            years.setdefault(year, []).append(
                {
                    "day": day,
                    "number": i + 1,
                    "name": text(name),
                    "statement": STATS + href,
                    "difficulty": {"avg": avgs[i], "max": maxes[i], "full": int(fulls[i][0]), "full_rel": float(fulls[i][1])},
                }
            )
    return years


def host_files(fetch: Fetcher, year: int) -> dict[str, dict[str, str]]:
    """Per task key (normalized file stem): official statement and solution files on the host page; key "" holds
    edition-level files."""
    url = HOST[year]["page"]
    page = fetch.get(raw(url))
    out: dict[str, dict[str, str]] = {"": {}}
    for href, label in links(page):
        link = snapshot(url, href)
        name = urllib.parse.unquote(href.rsplit("/", 1)[-1])
        if year == 2019 and "solutions" in name:
            # The 2024 snapshot of the page links a file whose nearest capture is a 404; this capture holds the PDF.
            out[""]["solutions"] = f"{WB}/20191214223712/{href}"
        elif year == 2020 and re.search(r"/Day\d/Problems/[^/]+Analysis\.pdf$", href):
            out.setdefault(norm_name(name.removesuffix(" Analysis.pdf")), {})["solution"] = link
        elif year == 2024 and name.startswith("Editorial"):
            out[""]["solutions"] = link
        elif year == 2025 and name.endswith("_analysis.pdf") and name.removesuffix("_analysis.pdf") in ARCHIVED_2025:
            out.setdefault(name.removesuffix("_analysis.pdf"), {})["solution"] = link
        elif year == 2024 and label == "statement":
            out.setdefault(name.removesuffix(".pdf"), {})["statement"] = link
        elif year == 2026 and href.startswith("/files/"):
            stem = name.removesuffix(".pdf")
            if stem.endswith("_presentation"):
                out.setdefault(stem.removesuffix("_presentation"), {})["solution"] = link
            else:
                out.setdefault(stem, {})["statement"] = link
    return out


def uoi_solutions(fetch: Fetcher) -> dict[int, str]:
    """Year -> the "Solutions" link of the EJOI table on archive.uoi.ua/oi/."""
    page = fetch.get(f"{UOI}/oi/")
    out = {}
    for tr in re.findall(r"(?s)<tr>(.*?)</tr>", page):
        cells = re.findall(r"(?s)<td>(.*?)</td>", tr)
        if len(cells) == 5 and "ejoi" in tr:
            m = re.search(r'href="([^"]+)"', cells[4])
            if m:
                out[int(text(cells[0]))] = m.group(1) if m.group(1).startswith("http") else UOI + m.group(1)
    return out


def ojuz(fetch: Fetcher) -> dict[int, list[tuple[str, str]]]:
    """Year -> (code, title) of the EJOI tasks on oj.uz."""
    out = {}
    for href, _ in links(fetch.get(f"{OJ}/problems/source/ejoi")):
        if m := re.fullmatch(r"/problems/source/ejoi(\d{4})", href):
            year = int(m.group(1))
            page = fetch.get(f"{OJ}{href}")
            out[year] = [(h.rsplit("/", 1)[1], t) for h, t in links(page) if h.startswith("/problem/view/")]
    return out


def codeforces(fetch: Fetcher) -> dict[str, str]:
    """Normalized name -> problem index of Codeforces contest 1012."""
    data = json.loads(fetch.get(CF_API))
    return {norm_name(p["name"]): p["index"] for p in data["result"]["problems"] if p.get("contestId") == CF_ROUND}


def eolymp(fetch: Fetcher, warnings: list[str]) -> dict[tuple[int, int], str]:
    """(year, day) -> eolymp contest URL, from the series listing (two pages)."""
    out = {}
    for page_no in (0, 1):
        url = f"{EOLYMP}?series=ejoi" + (f"&page={page_no}" if page_no else "")
        for href, label in links(fetch.get(url)):
            if m := re.fullmatch(r"EJOI (\d{4})\s*[-,]\s*Day (\d)", label):
                out[(int(m.group(1)), int(m.group(2)))] = "https://eolymp.com/en" + href
    if len(out) != 2 * len(YEARS):
        warnings.append(f"eolymp: {len(out)} day contests found")
    return out


def qoj(saved: Path, warnings: list[str]) -> dict[tuple[int, int], str]:
    """(year, day) -> QOJ contest URL, from the saved QOJ contest list; else from the previous data file."""
    out: dict[tuple[int, int], str] = {}
    path = saved / QOJ_SAVED
    if path.is_file():
        for href, label in links(path.read_text(encoding="utf-8", errors="replace")):
            if m := re.fullmatch(r"European Junior Olympiad in Informatics (\d{4}) Day (\d)", label):
                if re.fullmatch(r"https://qoj\.ac/contest/\d+", href):
                    out[(int(m.group(1)), int(m.group(2)))] = href
    else:
        warnings.append(f"no saved QOJ list in {saved}: QOJ links kept from the previous data file")
        for e in previous(SERIES).get("editions", []):
            for r in e["rounds"]:
                if "qoj.ac" in r.get("links", {}).get("judge", ""):
                    out[(e["year"], int(r["id"][1:]))] = r["links"]["judge"]
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--saved", type=Path, default=Path.home() / "Downloads" / "VNOJ", help="folder with the saved QOJ page")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)
    warnings: list[str] = []

    official = {e["year"]: e for e in json.loads(fetch.get(EDITIONS_JSON))["editions"]}
    stats = ejoi_eu(fetch)
    uoi = uoi_solutions(fetch)
    oj = ojuz(fetch)
    cf = codeforces(fetch)
    eo = eolymp(fetch, warnings)
    qj = qoj(args.saved.expanduser(), warnings)

    editions, problems = [], []
    for year in sorted(YEARS, reverse=True):
        tasks = stats.get(year, [])
        if len(tasks) != 6:
            warnings.append(f"{year}: {len(tasks)} tasks on ejoi.eu")
        files = host_files(fetch, year) if year in HOST else {"": {}}
        ed = official[year]
        edition_solutions = files[""].get("solutions") or (uoi.get(year) if year in (2017, 2021, 2022) else None)
        oj_left = list(oj.get(year, []))
        for t in tasks:
            key = norm_name(t["name"])
            name = TITLES.get((year, key), t["name"])
            if name == name.lower():
                name = name.capitalize()
            host = next((v for k, v in files.items() if k and (k == key or norm_name(k) == key)), {})
            link = {"statement": host.get("statement", t["statement"])}
            if host.get("solution"):
                link["solution"] = host["solution"]
            elif edition_solutions:
                link["solution"] = edition_solutions
            mirrors = []
            target = OJ_ALIAS.get(key, key)
            hit = next(((c, n) for c, n in oj_left if norm_name(n) in (target, norm_name(name))), None)
            if hit:
                oj_left.remove(hit)
                mirrors.append({"judge": "oj.uz", "code": hit[0]})
                link["judge"] = f"{OJ}/problem/view/{hit[0]}"
            if year == 2018 and key in cf:
                code = f"{CF_ROUND}{cf[key]}"
                mirrors.append({"judge": "codeforces", "code": code})
                link.setdefault("judge", f"https://codeforces.com/contest/{CF_ROUND}/problem/{cf[key]}")
                link["solution"] = CF_EDITORIAL
            problems.append(
                {
                    "id": f"ejoi-{year}-{t['day']}-{t['number']}",
                    "year": year,
                    "round": f"d{t['day']}",
                    "number": t["number"],
                    "name": name,
                    "links": {k: link[k] for k in ("judge", "statement", "solution") if k in link},
                    "mirrors": mirrors,
                    "difficulty": t["difficulty"],
                    "topics": [],
                }
            )
        for c, n in oj_left:
            warnings.append(f"{year}: oj.uz task {c} ({n}) not matched")
        host_page = HOST.get(year, {}).get("page")
        site = host_page or ed.get("archived") or None
        e_links = {"official": site}
        if edition_solutions:
            e_links["solutions"] = edition_solutions
        rounds = []
        for d in (1, 2):
            r_links = {}
            if (year, d) in qj:
                r_links["judge"] = qj[(year, d)]
            if (year, d) in eo:
                r_links["virtual"] = eo[(year, d)]
            rounds.append({"id": f"d{d}", "label": f"Day {d}", "links": r_links})
        editions.append(
            {
                "year": year,
                "label": f"EJOI {year}",
                "host": f"{ed['city']}, {ed['country']}" + (" (online)" if ed.get("online") else ""),
                "links": {k: v for k, v in e_links.items() if v},
                "rounds": rounds,
            }
        )

    merge_topics(SERIES, problems)
    data = {
        "series": SERIES,
        "name": "European Junior Olympiad in Informatics",
        "short": "EJOI",
        "retrieved": retrieved(SERIES),
        "note": NOTE,
        "sources": {
            "official": "https://ejoi.org/editions",
            "stats": f"{STATS}/Problems",
            "judge": f"{OJ}/problems/source/ejoi",
            "virtual": f"{EOLYMP}?series=ejoi",
            "archive": f"{UOI}/oi/",
        },
        "difficulty": "ioi-average",
        "first": min(e["year"] for e in editions),
        "last": max(e["year"] for e in editions),
        "editions": editions,
        "problems": problems,
    }
    path = write(SERIES, data)
    print(f"wrote {path}: {len(editions)} editions, {len(problems)} tasks, "
          f"{sum(1 for p in problems if p['mirrors'])} with a judge")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
