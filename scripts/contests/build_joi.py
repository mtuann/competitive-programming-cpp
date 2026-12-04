#!/usr/bin/env python3
"""Build data/contests/joi.json: the JOI Final Round (本選) and the JOI Spring Camp (春合宿), 2013-2026, one row per task.

Two parts of one JOI season, kept apart by the edition's `section`:
- final-round: the Final Round (本選), five tasks in one contest. In 2025/2026 JOI renamed its stages: the round in
               this place is the Semifinal Stage (セミファイナルステージ, six tasks).
- spring-camp: the Spring Camp (春合宿; called the Spring Training, 春季トレーニング, from 2023), four contest days of
               three tasks (four on day 1 in 2013-2015), which selects the IOI team. In 2025/2026 it is the Final Stage
               (ファイナルステージ). Practice (day 0) tasks are not included.

Sources (all public, fetched politely and cached in .cache/contests/):
- https://www.ioi-jp.org/problem_archive          the official list of past JOI contests (links to every year's page)
- https://www2.ioi-jp.org/joi/<fy>/<y>-ho/          a Final Round page: statements, test data, the review (解説) of each task
- https://www2.ioi-jp.org/camp/<y>/<y>-sp-tasks/    a Spring Camp page: statements, the review of each task
- https://atcoder.jp/contests/<id>/tasks           JOI's past-problem contests on AtCoder (joi<y>ho, joisc<y>, joisp<y>,
                                                  joisc2013-day<n>), linked from the official list as the judge for
                                                  practice; each task is matched to the official page by its order and
                                                  Japanese name.

Titles: the official English title where JOI gives one (the camp page from 2020, the AtCoder task name "日本語 (English)"
of JOI's own past-problem contests, the 2026 statements). The 2014-2016 camp tasks have Japanese titles only; their
English gloss in GLOSS is written for this site.

Usage: python3 -I scripts/contests/build_joi.py [--refresh]
Topics are not produced here; existing ones (and no_topic records) are kept (see common.merge_topics).
"""

from __future__ import annotations

import argparse
import html
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import Fetcher, add_rebuild_args, apply_rebuild_args, merge_topics, retrieved, write  # noqa: E402

SERIES = "joi"
ARCHIVE = "https://www.ioi-jp.org/problem_archive"
SITE = "https://www2.ioi-jp.org"
ATCODER = "https://atcoder.jp/contests"
YEARS = range(2013, 2027)

# English glosses of the camp tasks that have only a Japanese title (written for this site, not official).
GLOSS = {
    "2014-bus": "Commuting by Bus",
    "2014-growing": "Growing Vegetables is Fun",
    "2014-historical": "Historical Research",
    "2014-ramen": "Ramen Tasting",
    "2014-bottle": "Water Bottle",
    "2014-friends": "Making Friends",
    "2014-stamps": "Stamp Rally",
    "2014-joioji": "JOIOJI",
    "2014-scarecrows": "Scarecrows",
    "2014-voltage": "Voltage",
    "2014-constellation2": "Constellation for Two",
    "2014-kanji": "Kanji Word Chain",
    "2014-straps": "Straps",
    "2015-copypaste2": "Copy and Paste 2",
    "2015-enjoi": "A Fun Logo Design",
    "2015-growing2": "Growing Vegetables is Really Fun",
    "2015-ioioi_cards": "IOIOI Card Fortune-Telling",
    "2015-building3": "Building Decoration 3",
    "2015-keys": "Spare Keys",
    "2015-road_development": "Road Development",
    "2015-aaqqz": "AAQQZ",
    "2015-cardgame2": "A Very Fun Card Game",
    "2015-navigation": "Navigation",
    "2015-inheritance": "Inheritance",
    "2015-memory": "Memory Bound",
    "2015-walls": "Walls",
    "2016-matryoshka": "Matryoshka Dolls",
    "2016-memory2": "Concentration",
    "2016-solitaire": "Solitaire",
    "2016-employment": "Employment Plan",
    "2016-sandwich": "Sandwich",
    "2016-toilets": "Toilets",
    "2016-dungeon2": "Dungeon 2",
    "2016-sushi": "Conveyor-Belt Sushi",
    "2016-telegraph": "Telegraph",
    "2016-skating": "Dangerous Skating",
    "2016-snowy": "Snowy Roads",
    "2016-worst_reporter2": "Worst Reporter 2",
}

# 2026 Semifinal Stage: the titles printed on the statements (no AtCoder task list is public yet).
SF2026 = {
    1: ("座席3", "Seats 3"),
    2: ("宝石商", "Jeweler"),
    3: ("衣服", "Clothes"),
    4: ("川下り", "River Rafting"),
    5: ("新たな橋", "New Bridge"),
    6: ("奇妙な機械", "Strange Machine"),
}


def text(fragment: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fragment))).strip()


def links(page: str) -> list[tuple[str, str]]:
    """(href, text) of every link. Old pages close a link with a stray <a>, so a link's text ends at </a>, at the next
    <a or at the end of the cell."""
    page = re.sub(r"(?s)<(script|style).*?</\1>", "", page)
    return [(h, text(t)) for h, t in re.findall(r'(?s)<a\s[^>]*href="([^"]+)"[^>]*>(.*?)(?=<a[\s>]|</a>|</td>)', page)]


def split_title(s: str) -> tuple[str, str | None]:
    """"日本語 (English)" -> ("日本語", "English"); a title without an English part -> (title, None)."""
    s = unicodedata.normalize("NFKC", s).strip()
    m = re.fullmatch(r"(.*?)\s*\(([^()]*[A-Za-z][^()]*)\)", s) or re.fullmatch(r"(.*?):\s*([A-Za-z].*)", s)  # 2019: "日本語: English"
    return (m.group(1).strip(), m.group(2).strip()) if m else (s, None)


def jkey(s: str) -> str:
    """Japanese title key for matching across sites: NFKC, no spaces or punctuation, 二 for 2 (二人 / 2人)."""
    s = unicodedata.normalize("NFKC", s).replace("二", "2")
    return "".join(ch for ch in s if ch.isalnum())


def to_www2(url: str) -> str:
    return re.sub(r"^https?://www\.ioi-jp\.org/", f"{SITE}/", url)


def page_urls(fetch: Fetcher) -> tuple[dict[int, str], dict[int, str]]:
    """Year -> page of the Final Round (or 2026 Semifinal Stage) and of the Spring Camp (or 2026 Final Stage)."""
    finals, camps = {}, {}
    for href, _ in links(fetch.get(ARCHIVE)):
        if m := re.search(r"/joi/\d{4}/(\d{4})-(?:ho|sf)[-/]", href + "/"):
            finals.setdefault(int(m.group(1)), to_www2(href))
        elif m := re.search(r"/joi/\d{4}/(\d{4})-final/", href):
            camps.setdefault(int(m.group(1)), to_www2(href))
        elif m := re.search(r"/camp/(\d{4})/\d{4}-sp-tasks", href):
            camps.setdefault(int(m.group(1)), to_www2(href))
    return finals, camps


def absolute(base: str, href: str) -> str:
    if href.startswith("http"):
        return href
    return base.rsplit("/", 1)[0] + "/" + href.removeprefix("./")


def atcoder_tasks(fetch: Fetcher, cid: str, warnings: list[str]) -> list[dict]:
    """Tasks of one AtCoder contest in order: task id and name. Split output-only tasks (K1..K6) count once."""
    try:
        page = fetch.get(f"{ATCODER}/{cid}/tasks?lang=en")
    except Exception as exc:  # noqa: BLE001 - a missing contest only loses judge links
        warnings.append(f"AtCoder {cid}: {exc}")
        return []
    rows, seen = [], set()
    for tr in re.findall(r"(?s)<tr>(.*?)</tr>", page):
        cells = re.findall(rf'<a href="/contests/{re.escape(cid)}/tasks/([A-Za-z0-9_]+)">([^<]*)</a>', tr)
        if len(cells) < 2:
            continue
        name = html.unescape(cells[1][1]).strip()
        ja, en = split_title(name)
        if jkey(ja) in seen:
            continue
        seen.add(jkey(ja))
        rows.append({"task": cells[0][0], "ja": ja, "en": en})
    return rows


def parse_final(year: int, url: str, page: str) -> dict:
    """Tasks of one Final Round page: number -> statement (English if any), review; plus edition-level files."""
    ls = links(page)
    hrefs = {h.removeprefix("./") for h, _ in ls}
    prefix = f"{year}-sf" if "-sf/" in url else f"{year}-ho"
    numbers = sorted({int(m.group(1)) for h in hrefs if (m := re.fullmatch(rf"{prefix}-t(\d)-review\.pdf", h))})
    tasks = []
    for n in numbers:
        statement = next((f for f in (f"{prefix}-t{n}-en.pdf", f"{prefix}-en.pdf", f"{prefix}-t{n}.pdf", f"{prefix}.pdf") if f in hrefs), None)
        tasks.append({"n": n, "statement": absolute(url, statement) if statement else None, "review": absolute(url, f"{prefix}-t{n}-review.pdf")})
    tests = next((h for h in hrefs if re.fullmatch(rf"(?:joi)?{prefix}-data\.zip", h)), None)
    problemset = next((h for h in (f"{prefix}-en.pdf", f"{prefix}.pdf") if h in hrefs), None)
    return {"tasks": tasks, "tests": absolute(url, tests) if tests else None, "problemset": absolute(url, problemset) if problemset else None}


CAMP_REVIEW = re.compile(r"\./(?:(?:day|contest)(\d)/([a-z0-9_]+)-review\.pdf|\d{4}-sp-d(?:ay)?(\d)-([a-z0-9_]+)-review\.pdf)")


def parse_camp(year: int, url: str, page: str) -> list[dict]:
    """Contest-day tasks of one Spring Camp page in page order: day, slug, titles, statement, review."""
    ls = links(page)
    hrefs = {h.removeprefix("./"): t for h, t in ls}
    tasks = []
    for href, label in ls:
        m = CAMP_REVIEW.fullmatch(href)
        if not m:
            continue
        day, slug = (int(m.group(1)), m.group(2)) if m.group(1) else (int(m.group(3)), m.group(4))
        folder = f"{'contest' if f'contest{day}/{slug}.pdf' in hrefs else 'day'}{day}"
        own = hrefs.get(f"{folder}/{slug}.pdf")  # 2018 on: the task's own statement, titled "日本語 (English)"
        ja, en = split_title(own if own else label)
        candidates = [f"{folder}/{slug}-en.pdf", f"{year}-sp-d{day}-en.pdf", f"{folder}/{slug}.pdf", f"{year}-sp-d{day}.pdf", f"{year}-sp-day{day}.pdf"]
        statement = next((c for c in candidates if c in hrefs), None)
        tasks.append(
            {
                "day": day,
                "slug": slug,
                "ja": ja,
                "en": en,
                "statement": absolute(url, statement) if statement else None,
                "review": absolute(url, href),
            }
        )
    return tasks


def camp_contests(year: int) -> list[tuple[str, int | None]]:
    """AtCoder contest ids of a camp year, with the day they cover (None = all days)."""
    if year == 2013:
        return [(f"joisc2013-day{d}", d) for d in range(1, 5)]
    if 2014 <= year <= 2022:
        return [(f"joisc{year}", None)]
    if 2023 <= year <= 2025:
        return [(f"joisp{year}", None)]
    return []


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refresh", action="store_true")
    add_rebuild_args(parser)
    args = parser.parse_args()
    apply_rebuild_args(args)
    fetch = Fetcher(args.refresh)
    finals, camps = page_urls(fetch)

    editions, problems, warnings = [], [], []
    for year in sorted(YEARS, reverse=True):
        # Final Round (2026: Semifinal Stage).
        if year in finals:
            url = finals[year]
            sf = "-sf/" in url
            info = parse_final(year, url, fetch.get(url))
            cid = None if sf else f"joi{year}ho"
            at = atcoder_tasks(fetch, cid, warnings) if cid else []
            if at and len(at) != len(info["tasks"]):
                warnings.append(f"{year} final: {len(info['tasks'])} tasks on the official page, {len(at)} on AtCoder {cid}")
                at = []
            rid = "sf" if sf else "ho"
            for i, t in enumerate(info["tasks"]):
                if sf:
                    ja, en = SF2026[t["n"]]
                elif at:
                    ja, en = at[i]["ja"], at[i]["en"]
                else:
                    ja, en = None, None
                if not en:
                    warnings.append(f"{year} final task {t['n']}: no English title")
                link = {
                    "judge": f"{ATCODER}/{cid}/tasks/{at[i]['task']}" if at else None,
                    "statement": t["statement"],
                    "solution": t["review"],
                }
                problems.append(
                    {
                        "id": f"joi-{year}-{rid}-{t['n']}",
                        "year": year,
                        "round": rid,
                        "number": t["n"],
                        "name": en or ja,
                        "name_ja": ja,
                        "links": {k: v for k, v in link.items() if v},
                        "mirrors": [{"judge": "atcoder", "code": at[i]["task"]}] if at else [],
                        "topics": [],
                    }
                )
            editions.append(
                {
                    "year": year,
                    "key": f"{year}-final",
                    "section": "final-round",
                    "label": f"JOI {year} Semifinal Stage" if sf else f"JOI {year} Final Round",
                    "links": {k: v for k, v in {"official": url, "problemset": info["problemset"], "tests": info["tests"]}.items() if v},
                    "rounds": [
                        {
                            "id": rid,
                            "label": "Semifinal Stage" if sf else "Final Round",
                            "links": {"judge": f"{ATCODER}/{cid}"} if at else {},
                        }
                    ],
                }
            )

        # Spring Camp (2023-2025: Spring Training; 2026: Final Stage).
        if year in camps:
            url = camps[year]
            tasks = parse_camp(year, url, fetch.get(url))
            day_judge: dict[int, str] = {}
            at_by_day: dict[int, list[dict]] = {}
            for cid, day in camp_contests(year):
                rows = atcoder_tasks(fetch, cid, warnings)
                for r in rows:
                    r["cid"] = cid
                if day is None:
                    flat = rows
                    if len(flat) != len(tasks):
                        warnings.append(f"{year} camp: {len(tasks)} tasks on the official page, {len(flat)} on AtCoder {cid}")
                        continue
                    for t, r in zip(tasks, flat):
                        at_by_day.setdefault(t["day"], []).append(r)
                        day_judge[t["day"]] = f"{ATCODER}/{cid}"
                else:
                    at_by_day[day] = rows
                    day_judge[day] = f"{ATCODER}/{cid}"
            # Camp tasks are named "JOI SC <year> Day N" everywhere (teacher decision 2026-12-04); the official stage
            # name stays in the edition label.
            label = f"JOI SC {year} (Final Stage)" if year >= 2026 else f"JOI SC {year} (Spring Training)" if year >= 2023 else f"JOI SC {year} (Spring Camp)"
            days = sorted({t["day"] for t in tasks})
            for day in days:
                day_tasks = [t for t in tasks if t["day"] == day]
                at = at_by_day.get(day, [])
                if at and len(at) != len(day_tasks):
                    warnings.append(f"{year} camp day {day}: {len(day_tasks)} official tasks, {len(at)} on AtCoder")
                    at = []
                for i, t in enumerate(day_tasks, 1):
                    a = at[i - 1] if at else None
                    if a and jkey(a["ja"]) != jkey(t["ja"]):
                        warnings.append(f"{year} day {day} task {i}: official {t['ja']!r}, AtCoder {a['ja']!r} (matched by order)")
                    en = t["en"] or (a["en"] if a else None)
                    gloss = GLOSS.get(f"{year}-{t['slug']}")
                    if not en and not gloss:
                        warnings.append(f"{year} day {day} {t['slug']}: no English title and no gloss")
                    link = {
                        "judge": f"{ATCODER}/{a['cid']}/tasks/{a['task']}" if a else None,
                        "statement": t["statement"],
                        "solution": t["review"],
                    }
                    p = {
                        "id": f"joi-{year}-sp-{day}-{i}",
                        "year": year,
                        "round": f"d{day}",
                        "number": i,
                        "name": en or t["ja"],
                        "name_ja": t["ja"],
                        "links": {k: v for k, v in link.items() if v},
                        "mirrors": [{"judge": "atcoder", "code": a["task"]}] if a else [],
                        "topics": [],
                    }
                    if not en and gloss:
                        p["gloss"] = gloss
                    problems.append(p)
            editions.append(
                {
                    "year": year,
                    "key": f"{year}-camp",
                    "section": "spring-camp",
                    "short": "JOI SC",
                    "label": label,
                    "links": {"official": url},
                    "rounds": [
                        {"id": f"d{d}", "label": f"Day {d}", "links": {"judge": day_judge[d]} if d in day_judge else {}} for d in days
                    ],
                }
            )

    merge_topics(SERIES, problems)
    data = {
        "series": SERIES,
        "name": "Japanese Olympiad in Informatics",
        "short": "JOI",
        "retrieved": retrieved(SERIES),
        "note": (
            "Built by scripts/contests/build_joi.py from the official JOI pages (www2.ioi-jp.org, listed on "
            "www.ioi-jp.org/problem_archive) and JOI's past-problem contests on AtCoder. One edition per contest, keyed "
            "year-final / year-camp; `section` is final-round (the Final Round, 本選; in 2026 the Semifinal Stage) or "
            "spring-camp (the Spring Camp, 春合宿; the Spring Training, 春季トレーニング, in 2023-2025; the Final Stage in "
            "2026). Practice (day 0) tasks are left out. `solution` is the official review (解説, in Japanese) of the "
            "task. `name` is the official English title where JOI gives one (the camp pages from 2020, the English part "
            "of the AtCoder task names, the 2026 statements); `name_ja` is the Japanese title; the 2014-2016 camp tasks "
            "have no official English title, so `gloss` is an English gloss written for this site. AtCoder tasks are "
            "matched to the official tasks by order and checked by Japanese name. The 2026 contests have no public "
            "AtCoder task list yet. No difficulty column: JOI publishes score files, not per-task averages. Camp editions carry "
            "`short` \"JOI SC\", so camp tasks read \"JOI SC <year> Day N\". One topic is a teacher decision, not a named "
            "technique: the 2018 Bitaro's Party review uses a square-root threshold without naming it, so its "
            "sqrt-decomposition record quotes the threshold step verbatim and is marked checked: teacher."
        ),
        "sources": {"official": ARCHIVE, "judge": f"{ATCODER}/archive"},
        "difficulty": "none",
        "first": min(e["year"] for e in editions),
        "last": max(e["year"] for e in editions),
        "editions": editions,
        "problems": problems,
    }
    path = write(SERIES, data)
    camp_n = sum(1 for p in problems if p["round"].startswith("d"))
    print(f"wrote {path.relative_to(path.parents[2])}: {len(editions)} contests, {len(problems)} tasks ({len(problems) - camp_n} final, {camp_n} camp)")
    for w in warnings:
        print("warning:", w)


if __name__ == "__main__":
    main()
