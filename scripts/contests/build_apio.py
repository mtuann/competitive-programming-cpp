#!/usr/bin/env python3
"""Build data/contests/apio.json: the APIO contest tasks of the chosen years, one row per task.

Sources (all public, fetched politely and cached in .cache/contests/):
- https://oj.uz/problems/source/apioYYYY             the oj.uz judge page of every task, in contest order
- https://oj.uz/problem/view/<code>                  the English statement PDF that oj.uz shows (static.oj.uz)
- https://apio2020.toki.id/tasks                     official 2020 statements (oj.uz has no PDF for 2020)
- https://www.apio2026.ntnu.tw/tasks                 official 2026 editorial of every task
- HOST below                                         official host sites and materials, checked by hand

The old APIO domain (apio-olympiad.org) now serves a gambling site: it is never fetched or linked, nor any Wayback
copy of it. Old host domains that expired are only linked through Wayback snapshots taken around the contest, never
live (apio2022.org, for one, now serves gambling ads too). APIO publishes no per-task score statistics, so there is
no difficulty column.

Usage: python3 scripts/contests/build_apio.py [--first 2013] [--last 2026] [--refresh]
Topics are not produced here; existing ones are kept (see common.merge_topics).
"""

from __future__ import annotations

import argparse
import html
import re
import sys
import urllib.parse

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from common import Fetcher, add_rebuild_args, apply_rebuild_args, merge_topics, norm_name, retrieved, write  # noqa: E402

OJ = "https://oj.uz"
WB = "https://web.archive.org/web"
HOST_2020 = "https://apio2020.toki.id/tasks"
HOST_2026 = "https://www.apio2026.ntnu.tw/tasks"
BLOCKED = "apio-olympiad.org"

# Official host materials per year, checked by hand on 2026-12-03. "official" is the host site (a Wayback snapshot
# from the contest year when the domain is gone), "solutions" the official analysis, "tests" the official test data.
# A key is left out when no official copy could be found; the gaps are listed in NOTE.
HOST: dict[int, dict[str, str]] = {
    2013: {
        "official": f"{WB}/20130809213331/http://apio.comp.nus.edu.sg/",
        "solutions": f"{WB}/20150317164111/http://apio.comp.nus.edu.sg/APIO_2013_Solutions_final.pdf",
        "tests": f"{WB}/20150317164125/http://apio.comp.nus.edu.sg/TestData.zip",
    },
    2014: {
        "official": f"{WB}/20141018112536/http://olympiads.kz/apio2014/",
        "tests": f"{WB}/20150317175100/http://olympiads.kz/apio2014/apio2014_testdata.zip",
    },
    2015: {
        "official": f"{WB}/20150801005105/http://apio2015.org/",
        "solutions": "https://github.com/ia-toki/apio-2015/blob/master/analysis.pdf",
        "tests": f"{WB}/20150611023458/http://apio2015.org/APIO2015TestData.zip",
    },
    2016: {
        "official": f"{WB}/20160722044159/http://apio2016.org/",
        "tests": "https://github.com/apio-2016/apio2016-tasks",
    },
    2017: {"official": f"{WB}/20180903103144/http://apio17.org/competition/tasks/"},
    2018: {
        "official": f"{WB}/20180628052658/http://apio2018.ru/competition/olympiad-materials/",
        "tests": f"{WB}/20230227181354/https://apio2018.ru/upload/APIO2018_archive.zip",
    },
    2019: {
        "official": f"{WB}/20190718095152/https://apio2019.ru/competition/olympiad-materials/",
        "tests": f"{WB}/20230227180500/https://apio2019.ru/upload/statements/apio2019_full.zip",
    },
    2020: {
        "official": HOST_2020,
        "solutions": "https://apio2020.toki.id/assets/problem_discussion.pdf",
        "tests": "https://github.com/ia-toki/apio-2020-testcases",
    },
    2021: {
        "official": "https://apio2021.toki.id/tasks",
        "solutions": "https://apio2021.toki.id/assets/APIO_2021_Problem_Discussions.pdf",
        "tests": "https://github.com/ia-toki/apio-2021",
    },
    2022: {"tests": "https://github.com/apio2022/apio2022_tasks"},
    2023: {},
    2024: {"tests": "https://github.com/APIO-2024/apio2024_tasks"},
    2025: {"official": "https://apio2025.uz/", "tests": "https://github.com/apio2025/apio2025_tasks"},
    2026: {"official": HOST_2026, "tests": "https://github.com/apio2026/apio-2026"},
}

# Per-task official links that no page lists in a parseable way (oj.uz code -> links), checked by hand.
TASK_LINKS: dict[str, dict[str, str]] = {
    "APIO14_palindrome": {"statement": f"{WB}/20150214115328/http://olympiads.kz/apio2014/apio2014_problemset.pdf"},
    "APIO14_sequence": {"statement": f"{WB}/20150214115328/http://olympiads.kz/apio2014/apio2014_problemset.pdf"},
    "APIO14_beads": {"statement": f"{WB}/20150214115328/http://olympiads.kz/apio2014/apio2014_problemset.pdf"},
    "APIO16_boat": {"solution": "https://github.com/apio-2016/apio2016-tasks/tree/master/boat/solutions"},
    "APIO16_fireworks": {"solution": "https://github.com/apio-2016/apio2016-tasks/tree/master/fireworks/solutions"},
    "APIO16_gap": {"solution": "https://github.com/apio-2016/apio2016-tasks/tree/master/gap/solutions"},
    "APIO24_september": {"solution": "https://github.com/APIO-2024/apio2024_tasks/blob/main/september/september-sol-en.pdf"},
    "APIO24_show": {"solution": "https://github.com/APIO-2024/apio2024_tasks/blob/main/show/Magic%20Show%20solution-EN.pptx"},
}

# Tasks of the contest that oj.uz does not have: (year, number, name, links). Names from the official solutions.
EXTRA_TASKS = [
    (2013, 3, "Tasks Author", {"statement": HOST[2013]["solutions"]}),
]

NOTE = (
    "Built by scripts/contests/build_apio.py from oj.uz (judge and English statement of every task) and the official "
    "host sites and repositories of each year. The old APIO domain is not linked: it now serves a gambling site. Expired "
    "host domains are linked only through Wayback snapshots from the contest time. Task numbers follow the oj.uz order, "
    "which matches the host task lists where they exist. APIO publishes no per-task statistics, so there is no "
    "difficulty. Gaps: 2013 task 3 (Tasks Author, an output-only task) has no judge; its statement is in the official "
    "solutions booklet. No official analysis was found for 2014, 2016-2019 and 2022-2025 (2016 has official solution "
    "code; 2024 has official solutions for September and Magic Show only). No host page could be verified for 2022 "
    "(its host domain now serves gambling ads and has no contest-time Wayback snapshot), 2023 (the host site's "
    "snapshots are empty script pages; the apio2023 GitHub task repository is not linked from any page we could verify, so it is left out) "
    "and 2024 (same, but its task repository is linked from the APIO 2025 site). 2017 test data was not archived."
)


def text(fragment: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def oj_statement(page: str) -> str | None:
    """The English statement PDF that the oj.uz problem page embeds, if any."""
    for m in re.findall(r'viewer\.html\?file=([^&"]+)', page):
        url = urllib.parse.unquote(html.unescape(m))
        if url.startswith("https://static.oj.uz/") and url.endswith("statement_en.pdf"):
            return url
    return None


def host_2020_statements(page: str) -> dict[str, str]:
    """task slug -> official English statement on the 2020 host site."""
    return {slug: f"https://apio2020.toki.id/assets/statements/{slug}_en.pdf" for slug in re.findall(r'href="/assets/statements/([a-z]+)_en\.pdf"', page)}


def host_2026_editorials(page: str) -> dict[str, str]:
    """task slug -> official editorial on the 2026 host site. The page has one section per task, each starting with
    '<slug> (<name>)' and holding links labeled 'Official English', 'Test data ...' and 'Editorial'."""
    body = re.sub(r"<script.*?</script>|<style.*?</style>", "", page, flags=re.S)
    body = re.sub(r'<a [^>]*href="([^"]*)"[^>]*>', r" [[\1]] ", body)
    body = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", body)))
    out: dict[str, str] = {}
    marks = [(m.start(), m.group(1)) for m in re.finditer(r"\b([a-z]+) \( ?[A-Z][^)]*\)", body)]
    for i, (start, slug) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else len(body)
        m = re.search(r"\[\[(https://drive\.google\.com/file/d/[^\]]+)\]\] Editorial", body[start:end])
        if m:
            out[slug] = m.group(1)
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--first", type=int, default=2013)
    parser.add_argument("--last", type=int, default=2026)
    parser.add_argument("--refresh", action="store_true")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)

    statements_2020 = host_2020_statements(fetch.get(HOST_2020)) if args.first <= 2020 <= args.last else {}
    editorials_2026 = host_2026_editorials(fetch.get(HOST_2026)) if args.first <= 2026 <= args.last else {}

    editions, problems, warnings = [], [], []
    for year in range(args.last, args.first - 1, -1):
        oj_page = f"{OJ}/problems/source/apio{year}"
        try:
            tasks = re.findall(r'href="/problem/view/([^"]+)"[^>]*>([^<]*)<', fetch.get(oj_page))
        except Exception as exc:  # noqa: BLE001 - a missing year page is reported, not fatal
            warnings.append(f"{year}: oj.uz page failed ({exc})")
            continue
        if not tasks:
            warnings.append(f"{year}: no tasks on oj.uz")
            continue
        rows = []
        for number, (code, name) in enumerate(tasks, start=1):
            slug = code.split("_", 1)[1] if "_" in code else code
            links = {"judge": f"{OJ}/problem/view/{code}", "statement": oj_statement(fetch.get(f"{OJ}/problem/view/{code}"))}
            if year == 2020 and not links["statement"]:
                links["statement"] = statements_2020.get(slug)
            if year == 2026 and slug in editorials_2026:
                links["solution"] = editorials_2026[slug]
            links.update(TASK_LINKS.get(code, {}))
            if not links["statement"]:
                warnings.append(f"{year} task {number} {name!r}: no statement link")
            rows.append((number, text(name), links, [{"judge": "oj.uz", "code": code}]))
        for y, number, name, links in EXTRA_TASKS:
            if y == year:
                rows.append((number, name, dict(links), []))
        if year == 2026 and len(editorials_2026) < 3:
            warnings.append(f"2026: only {len(editorials_2026)} editorials found on the host page")

        for number, name, links, mirrors in sorted(rows):
            problems.append(
                {
                    "id": f"apio-{year}-{number}",
                    "year": year,
                    "round": "d1",
                    "number": number,
                    "name": name,
                    "links": {k: v for k, v in links.items() if v},
                    "mirrors": mirrors,
                    "topics": [],
                }
            )
        editions.append(
            {
                "year": year,
                "label": f"APIO {year}",
                "links": dict(HOST.get(year, {})),
                "rounds": [{"id": "d1", "label": "Contest", "links": {"judge": oj_page}}],
            }
        )

    for p in problems:
        for url in p["links"].values():
            assert BLOCKED not in url, url
    for e in editions:
        for url in e["links"].values():
            assert BLOCKED not in url, url

    merge_topics("apio", problems)
    data = {
        "series": "apio",
        "name": "Asia-Pacific Informatics Olympiad",
        "short": "APIO",
        "retrieved": retrieved("apio"),
        "note": NOTE,
        "sources": {"judge": f"{OJ}/problems/source/apio"},
        "difficulty": "none",
        "first": min(e["year"] for e in editions),
        "last": max(e["year"] for e in editions),
        "editions": editions,
        "problems": problems,
    }
    path = write("apio", data)
    print(f"wrote {path.relative_to(path.parents[2])}: {len(editions)} years, {len(problems)} tasks")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
