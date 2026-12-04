#!/usr/bin/env python3
"""Build data/contests/icpc-vn.json: the ICPC contests held in Vietnam, 2016-2025, one row per problem.

Three kinds of contest, kept apart by the edition's `section`:
- regional:   the ICPC Asia regional contest held in Vietnam (Nha Trang, Ho Chi Minh City, Hanoi, Da Nang, Can Tho, Hue)
- national:   the ICPC Vietnam National contest, which selects the teams for the regional
- provincial: the Northern, Central and Southern provincial contests before the national round (one joint
              Northern and Central contest in 2020)

Sources (all public, fetched politely and cached in .cache/contests/; PDFs and ZIPs are only read for their text):
- https://github.com/icpcvn/icpcvn.github.io   the official archive of ICPC Vietnam ("Vietnam ICPC Archives", linked
  as the problem archive from https://www.olp.vn/ by the organizer VAIP): problem sets, scoreboards, editorials, judges'
  code, and in _data/editorials.yml the official "Upsolve" contest on VNOJ and the Kattis contest site of each year
- https://open.kattis.com/problem-sources/<source>   the Kattis judge page of the 2017-2020 problems (matched by name)
- VNOJ problem codes (https://oj.vnoi.info/problem/<code>) only where a named source gives the code: the repo's own
  data/vnoj-index.json (codes linked from VNOI Wiki articles), the VNOI tag archive (github.com/VNOI-Admin/vnoi-tags),
  or a VNOJ contest page saved by hand into --vnoj-dir (oj.vnoi.info blocks scripts). The contest-level VNOJ link of
  every year comes from the official archive.

Scoreboards are linked, never copied: they carry contestants' names. No difficulty is computed (see the data note).

Usage: python3 scripts/contests/build_icpc_vn.py [--refresh] [--vnoj-dir ~/Downloads/VNOJ] [--cache-only] [--out DIR]
Topics are not produced here; existing ones (and no_topic records) are kept (see common.merge_topics), and so are the
VNOJ codes and the retrieved date of the committed file (see attested_vnoj_codes and common.retrieved).
"""

from __future__ import annotations

import argparse
import html
import io
import json
import re
import sys
import urllib.parse
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_icpc_wf import clean, get_bytes, kattis_problems, pdf_pages  # noqa: E402
from common import ROOT, Fetcher, add_rebuild_args, apply_rebuild_args, merge_topics, norm_name, previous, retrieved, write  # noqa: E402

SERIES = "icpc-vn"
REPO = "icpcvn/icpcvn.github.io"
BRANCH = "master"
TREE = f"https://api.github.com/repos/{REPO}/git/trees/{BRANCH}?recursive=1"
RAW = f"https://raw.githubusercontent.com/{REPO}/{BRANCH}/"
SITE = "https://icpcvn.github.io/"
GH_TREE = f"https://github.com/{REPO}/tree/{BRANCH}/"
GH_BLOB = f"https://github.com/{REPO}/blob/{BRANCH}/"
KATTIS = "https://open.kattis.com"
VNOJ = "https://oj.vnoi.info"
VNOI_TAGS = "https://raw.githubusercontent.com/VNOI-Admin/vnoi-tags/main/data.json"
YEARS = range(2016, 2026)

# Archive folder -> (section, round label, part of the edition label, VNOJ code part).
STAGES = {
    "regional": ("regional", "Regional", None, "regional"),
    "national": ("national", "National", "Vietnam National", "national"),
    "northern": ("provincial", "Northern", "Vietnam Northern Provincial", "mb"),
    "central": ("provincial", "Central", "Vietnam Central Provincial", "mt"),
    "southern": ("provincial", "Southern", "Vietnam Southern Provincial", "mn"),
    "northern-central": ("provincial", "Northern and Central", "Vietnam Northern and Central Provincial", None),
}
STAGE_ORDER = ["regional", "national", "northern", "northern-central", "central", "southern"]

# Host city of the ICPC Asia regional, as printed on each year's problem set.
REGIONAL_HOST = {
    2016: "Nha Trang", 2017: "Ho Chi Minh City", 2018: "Hanoi", 2019: "Da Nang", 2020: "Can Tho",
    2021: "Hanoi", 2022: "Ho Chi Minh City", 2023: "Hue", 2024: "Hanoi", 2025: "Ho Chi Minh City",
}

# Kattis problem source of the contests Kattis hosted (read from the source line of one problem of each set).
KATTIS_SOURCES = {
    (2017, "northern"): "The 2017 ACM-ICPC Vietnam Northern Provincial Programming Contest",
    (2017, "national"): "The 2017 ACM - ICPC Vietnam National Programming Contest",
    (2017, "regional"): "The 2017 ACM - ICPC Asia Ho Chi Minh City Regional Contest",
    (2018, "national"): "The 2018 ICPC Vietnam National Programming Contest",
    (2018, "regional"): "The 2018 ICPC Asia Hanoi Regional Contest",
    (2019, "national"): "The 2019 ICPC Vietnam National Contest",
    (2019, "regional"): "The 2019 ICPC Asia Danang Regional Contest",
    (2020, "national"): "The 2020 ICPC Vietnam National Contest",
    (2020, "regional"): "The 2020 ICPC Asia Can Tho Regional Contest",
}

# Kattis problems published under another name than the problem set's: (year, stage, letter) -> Kattis id.
KATTIS_ALIAS = {(2017, "national", "H"): "nimcheater"}  # "How to cheat the Game of Nim" is "Nim Cheater" on Kattis

# Titles that the problem set does not give as text.
# 2024 Northern: the PDF is scanned (no text layer); titles read from the rendered pages ("Problem A / PILE", ...).
# 2025 Northern: the statements carry no letters; the 11 titles are in page order, which the 11 columns A-K of the
# official scoreboard follow (assumed: the scoreboard shows letters only).
NAME_FIXES = {
    (2024, "northern"): dict(zip("ABCDEFGHIJKL", [
        "PILE", "HUNTING DOG", "MAXIMUM SUM", "COMPLETE TASKS", "DIVISIBILITY FACTOR", "INDEPENDENT LINE",
        "NICESTR", "PRINTING", "REPLACEMENT", "SENSORS", "PALINDROMIC SEQUENCE", "EQPAIR"])),
    (2025, "northern"): dict(zip("ABCDEFGHIJK", [
        "GIFT", "MOVIE", "EXPERIENCE", "STOCK", "GRAPH", "GATO", "LINES", "EXPRESSIONS", "CyberFFT", "WALTZ",
        "TRAVEL"])),
}

# Judges' code in the archive, per problem: (year, stage) -> {letter: path}. Folders named by letter are found
# automatically; these are the files named otherwise.
CODE_FILES = {
    (2018, "regional"): {"F": "2018/regional/codes/funwithfibonacci.cpp"},
}
# 2019 Central has no problem set in the archive; its editorial opens each problem with a statement summary
# ("Tóm tắt đề"), so the statement link points to that page of the editorial.
SUMMARY_PAGES = {
    (2019, "central"): ("2019/central/Editorial.pdf",
                        {"A": 1, "B": 2, "C": 3, "D": 4, "E": 6, "F": 7, "G": 12, "H": 18, "I": 19, "J": 20, "K": 21, "L": 22}),
}

TITLE_LINE = [
    re.compile(r"^Problem\s+([A-Z])\s*[:.\-–]\s*(\S.*)$", re.I),
    re.compile(r"^([A-Z])\s*[.:]\s+(\S.*)$"),
]


def page_title(text: str) -> tuple[str, str] | None:
    """(letter, title) from the head of a statement page: "Problem A: Title", "Problem A" + next line, "A. TITLE"."""
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()][:14]
    for i, line in enumerate(lines):
        if re.search(r"\.\s?\.\s?\.", line):  # a table-of-contents line with dot leaders
            continue
        for pat in TITLE_LINE:
            m = pat.match(line)
            if m:
                return m.group(1).upper(), clean(m.group(2))
        m = re.fullmatch(r"Problem\s+([A-Z])", line, re.I)
        if m and i + 1 < len(lines) and not lines[i + 1].startswith("Problem ID"):
            return m.group(1).upper(), clean(lines[i + 1])
    return None


def titles_from_pdf(data: bytes) -> dict[str, str]:
    out: dict[str, str] = {}
    for text in pdf_pages(data):
        found = page_title(text)
        if found and found[0] not in out:
            out[found[0]] = found[1]
    return out


def titles_from_zip(data: bytes) -> dict[str, str]:
    out: dict[str, str] = {}
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for name in z.namelist():
            if name.startswith("__MACOSX") or not name.lower().endswith(".pdf"):
                continue
            for letter, title in titles_from_pdf(z.read(name)).items():
                out.setdefault(letter, title)
    return out


def titles_from_scoreboard(page: str) -> dict[str, str]:
    """Problem titles of a DOMjudge / bkdnOJ scoreboard (header tooltips) or a Kattis standings page."""
    out: dict[str, str] = {}
    for m in re.finditer(r'<th[^>]*title="[Pp]roblem ([^"]*)"[^>]*>(.*?)</th>', page, re.S):
        letter = re.sub(r"<[^>]+>", " ", m.group(2)).strip()
        title = html.unescape(m.group(1)).strip().strip("'")
        if re.fullmatch(r"[A-Z]", letter):
            out[letter] = clean(title)
    for m in re.finditer(r'data-original-title="([^"]+)">([A-Z])</a>', page):
        out.setdefault(m.group(2), clean(html.unescape(m.group(1))))
    return out


def upsolve_links(yml: str) -> dict[tuple[int, str], dict[str, str]]:
    """(year, stage) -> {"upsolve": VNOJ contest, "info": Kattis contest site} from the archive's _data/editorials.yml."""
    out: dict[tuple[int, str], dict[str, str]] = {}
    year = stage = None
    names = {"Regional": "regional", "National": "national", "Northern": "northern", "Central": "central",
             "Southern": "southern", "Northern - Central": "northern-central"}
    title = None
    for line in yml.splitlines():
        if m := re.match(r"- year: (\d{4})", line):
            year = int(m.group(1))
        elif m := re.match(r"\s+- type: (.+)$", line):
            stage = names.get(m.group(1).strip())
        elif m := re.match(r"\s+- title: (.+)$", line):
            title = m.group(1).strip()
        elif (m := re.match(r"\s+url: (\S+)$", line)) and year and stage:
            if title == "Upsolve":
                out.setdefault((year, stage), {})["upsolve"] = m.group(1)
            elif title == "Full information":
                out.setdefault((year, stage), {})["info"] = m.group(1)
    return out


def attested_vnoj_codes(fetch: Fetcher, vnoj_dir: Path | None) -> dict[str, list[str]]:
    """VNOJ code -> names, for codes a named source gives: the repo's VNOI Wiki index, the VNOI tag archive and
    VNOJ pages saved by hand (any saved page that links /problem/icpcYY_...)."""
    codes: dict[str, list[str]] = {}
    index = json.loads((ROOT / "data" / "vnoj-index.json").read_text(encoding="utf-8"))
    for p in index["problems"]:
        codes.setdefault(p["code"], []).extend(p.get("names", []))
    for p in json.loads(fetch.get(VNOI_TAGS))["problems"]:
        if p.get("judge") == "VNOJ":
            codes.setdefault(p["url"].rsplit("/", 1)[1].lower(), []).append(p["name"])
    if vnoj_dir and vnoj_dir.is_dir():
        for path in vnoj_dir.glob("*.html"):
            text = path.read_text(encoding="utf-8", errors="replace")
            for code, name in re.findall(r'href="(?:https://oj\.vnoi\.info)?/problem/(icpc\d\d_[a-z0-9_]+)"[^>]*>([^<]*)<', text):
                codes.setdefault(code.lower(), []).append(html.unescape(name).strip())
    # Codes an earlier build attested (from pages saved then) stay, so a rebuild without those pages keeps the
    # VNOJ mirrors instead of dropping them.
    for p in previous(SERIES).get("problems", []):
        for m in p.get("mirrors", []):
            if m.get("judge") == "vnoj":
                codes.setdefault(m["code"], []).append(p["name"])
    return {c: n for c, n in codes.items() if re.fullmatch(r"icpc\d\d_[a-z0-9]+(?:_[a-z0-9]+)?_[a-z]", c)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--vnoj-dir", type=Path, default=Path.home() / "Downloads" / "VNOJ",
                        help="folder of VNOJ pages saved by hand (read as text only)")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)

    paths = [t["path"] for t in json.loads(fetch.get(TREE))["tree"] if t["type"] == "blob"]
    dirs = {p.rsplit("/", 1)[0] for p in paths}
    links_yml = upsolve_links(fetch.get(RAW + "_data/editorials.yml"))
    vnoj = attested_vnoj_codes(fetch, args.vnoj_dir)

    editions, problems, warnings = [], [], []
    for year in YEARS:
        for stage in STAGE_ORDER:
            folder = f"{year}/{stage}"
            files = sorted(p for p in paths if p.startswith(folder + "/") and p.count("/") == 2)
            if not files:
                continue
            section, round_label, label_part, vnoj_part = STAGES[stage]
            names = {p.rsplit("/", 1)[1]: p for p in files}
            problemset = names.get("problems.pdf") or names.get("problems.zip")
            per_problem = {m.group(1): p for p in files if (m := re.fullmatch(r".*/prob-([A-Z])\.pdf", p))}
            scoreboard = next((p for n, p in names.items() if re.fullmatch(r"(?i)(scoreboard|standings)\.html?", n)), None)
            editorial = next((p for n, p in names.items() if n.lower() == "editorial.pdf"), None)
            if year == 2016 and stage == "regional":
                editorial = "2016/regional/solutions/ACMICPCRegionalVietnam2016-Editorial.pdf"

            # Titles: the problem set, else the scoreboard header, else a fix.
            titles: dict[str, str] = {}
            if problemset:
                data = get_bytes(RAW + problemset, args.refresh)
                titles = titles_from_zip(data) if problemset.endswith(".zip") else titles_from_pdf(data)
            elif per_problem:
                for letter, p in per_problem.items():
                    titles.update(titles_from_pdf(get_bytes(RAW + p, args.refresh)))
            board = titles_from_scoreboard(fetch.get(RAW + scoreboard)) if scoreboard else {}
            if not titles:
                titles = dict(board)
            titles.update(NAME_FIXES.get((year, stage), {}))
            if board and set(board) - set(titles):
                warnings.append(f"{folder}: scoreboard letters {sorted(set(board) - set(titles))} have no statement")
            if board and set(titles) - set(board):
                warnings.append(f"{folder}: problem set letters {sorted(set(titles) - set(board))} are not on the scoreboard")
            if not titles:
                warnings.append(f"{folder}: no titles found; contest left out")
                continue

            kattis_src = KATTIS_SOURCES.get((year, stage))
            kattis = kattis_problems(fetch, [kattis_src]) if kattis_src else {}
            ylinks = links_yml.get((year, stage), {})
            upsolve = ylinks.get("upsolve")
            round_id = stage

            for number, letter in enumerate(sorted(titles), 1):
                name = titles[letter]
                judge = None
                mirrors = []
                if kattis:
                    match = kattis.get(norm_name(name))
                    alias = KATTIS_ALIAS.get((year, stage, letter))
                    if alias:
                        match = next((m for m in kattis.values() if m[0] == alias), None)
                    if match:
                        judge = f"{KATTIS}/problems/{match[0]}"
                        mirrors.append({"judge": "kattis", "code": match[0]})
                    else:
                        warnings.append(f"{folder} {letter} {name!r}: no Kattis problem with this name")
                # VNOJ problem codes use the stage, not the upsolve contest id (icpc21_regional_m holds icpc21_regional_a).
                code = f"icpc{year % 100:02d}_{vnoj_part}_{letter.lower()}" if vnoj_part else None
                vnoj_link = None
                if code and code in vnoj:
                    known = [n for n in vnoj[code] if n]
                    # A source names the task by its title, or only by its letter ("Bài F - ICPC miền Nam 2023").
                    if known and not any(norm_name(name) in norm_name(n) or re.search(rf"(?i)\bbài {letter}\b", n)
                                         or norm_name(n) == letter.lower() for n in known):
                        warnings.append(f"{folder} {letter} {name!r}: VNOJ {code} is named {known[0]!r}")
                    mirrors.append({"judge": "vnoj", "code": code})
                    # Kattis stays the main judge for 2017-2020; VNOJ is then a second, smaller link.
                    if judge:
                        vnoj_link = f"{VNOJ}/problem/{code}"
                    else:
                        judge = f"{VNOJ}/problem/{code}"
                statement = per_problem.get(letter) or problemset
                if not statement and (year, stage) in SUMMARY_PAGES:
                    pdf, pages = SUMMARY_PAGES[(year, stage)]
                    statement = f"{pdf}#page={pages[letter]}"
                code_dir = next((d for d in (f"{folder}/{letter}", f"{folder}/solutions/{letter}") if d in dirs), None)
                code_file = CODE_FILES.get((year, stage), {}).get(letter) or next(
                    (p for p in paths if p == f"{folder}/codes/{letter.lower()}.cpp"), None)
                solution = GH_TREE + code_dir if code_dir else (GH_BLOB + code_file if code_file else None)
                links = {
                    "judge": judge,
                    "statement": SITE + statement if statement else (judge if kattis else None),
                    "solution": solution,
                    "vnoj": vnoj_link,
                }
                problems.append({
                    "id": f"{SERIES}-{year}-{stage}-{letter.lower()}",
                    "year": year,
                    "round": round_id,
                    "number": number,
                    "letter": letter,
                    "name": name,
                    "links": {k: v for k, v in links.items() if v},
                    "mirrors": mirrors,
                    "topics": [],
                })

            if section == "regional":
                label = f"ICPC Asia {REGIONAL_HOST[year]} Regional {year}"
            else:
                label = f"ICPC {label_part} {year}"
            round_links = {}
            if upsolve:
                round_links["judge"] = upsolve
            elif kattis_src:
                round_links["judge"] = f"{KATTIS}/problem-sources/{urllib.parse.quote(kattis_src)}"
            edition_links = {
                "official": ylinks.get("info"),
                "solutions": SITE + editorial if editorial else None,
                "problemset": SITE + problemset if problemset else None,
                "standings": SITE + scoreboard if scoreboard else None,
            }
            editions.append({
                "year": year,
                "key": f"{year}-{stage}",
                "section": section,
                "label": label,
                "links": {k: v for k, v in edition_links.items() if v},
                "rounds": [{"id": round_id, "label": round_label, "links": round_links}],
            })

    merge_topics(SERIES, problems)
    data = {
        "series": SERIES,
        "name": "ICPC Vietnam",
        "short": "ICPC VN",
        "retrieved": retrieved(SERIES),
        "note": (
            "Built by scripts/contests/build_icpc_vn.py from the official ICPC Vietnam archive "
            "(icpcvn.github.io, linked by the organizer VAIP from olp.vn): problem sets, scoreboards, editorials and "
            "judges' code of every contest held in Vietnam, plus its list of the VNOJ upsolve contest or Kattis "
            "contest site of each year. One edition per contest, keyed year-stage (2025-regional, 2025-national, "
            "2025-northern, ...); `section` groups them into the ICPC Asia regional held in Vietnam, the ICPC "
            "Vietnam National contest and the provincial contests (Northern, Central, Southern; one joint Northern "
            "and Central contest in 2020). The round id is the stage, so a (year, round) pair names one contest. "
            "The 2017-2020 national and regional problems, and the 2017 Northern ones, are linked to Kattis (matched "
            "by name on its problem-source pages); a VNOJ problem is linked only where a named source gives its code "
            "(VNOI Wiki, the VNOI tag archive, or a VNOJ page saved by hand: the 2021-2025 upsolve contest pages and "
            "the VNOJ problem search for 2019 and 2020). A task on Kattis keeps Kattis as its judge and gets its VNOJ "
            "problem as the extra link `vnoj`; every contest from 2021 also links its VNOJ upsolve contest. Titles come from the problem sets; 2018 and 2019 Central from the scoreboard header "
            "(2019 Central has no problem set in the archive, so its statement links open the statement summary at the "
            "head of each problem in the editorial), 2017 Northern from its Kattis standings, 2024 "
            "Northern from the rendered pages (no text layer) and 2025 Northern in page order (the statements have "
            "no letters). 2024 Southern L (Lights) is in the problem set but not on the scoreboard. The 2021 "
            "Regional reused four problems of the 2021 National (E, F, G, K). Scoreboards are linked, never copied, "
            "and no solved counts are given: the scoreboards come from five judge systems and several are frozen "
            "or partial. `solution` is the judges' code in the archive; `solutions` on an edition is the editorial "
            "the archive publishes (2016-2019). The 2015 regional and the 2026 rounds are outside 2016-2025."
        ),
        "sources": {"archive": f"https://github.com/{REPO}", "official": "https://www.olp.vn/", "judge": VNOJ},
        "difficulty": "none",
        "first": min(e["year"] for e in editions),
        "last": max(e["year"] for e in editions),
        "editions": editions,
        "problems": problems,
    }
    path = write(SERIES, data)
    print(f"wrote {path}: {len(editions)} contests, {len(problems)} problems")
    for e in editions:
        rows = [p for p in problems if p["id"].startswith(f"{SERIES}-{e['key']}-")]
        print(f"  {e['key']:<22} {len(rows):>2} problems, judge {sum('judge' in p['links'] for p in rows):>2}, "
              f"code {sum('solution' in p['links'] for p in rows):>2}, links {sorted(e['links'])}")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
