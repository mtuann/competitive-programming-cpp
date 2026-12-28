# Data files

Edit only the files in the first table. The files in the second table are written by a script, and an edit there is lost at
the next run.

## Written by hand

| File | Holds | Read by |
| --- | --- | --- |
| `topic-resources.json` | per topic: title, summary, microtopics, learning and practice sources | the catalog generator, contest pages |
| `external-problem-pools.json` | per topic: extra problems for the Problem Finder, with tags and a reason | the catalog generator, the USACO page |
| `problem-overrides.json` | extra tags and patterns of solved notes, by problem code | the catalog generator |
| `problem-summaries.json` | statement summaries (EN + VI) of ladder problems without a solved note; add them through `scripts/consistency/merge_summaries.py` | the problem lists on topic pages |
| `cses-tasks.json` | every CSES task: name, section, topic | `build_cses_index.py`, the catalog generator |
| `usaco-index.json` | USACO Guide modules and the contest archive; `usaco_guide_tags.py` fills missing topics | the USACO page, contest pages |
| `contests/*.json` | the official contest archives; built once by `scripts/contests/build_*.py`, then topics are added by hand or with `apply_topics.py` | the contest pages, the Problem Finder |
| `handouts.json` | the pages printed to PDF | `build_handouts.mjs` |

Rules for `external-problem-pools.json`: a problem in several topics has the same title, source and URL everywhere; the title
is the judge's name, with the contest code in front for Codeforces and AtCoder (`915E - ...`, `ABC314 E - ...`); `source` is the
judge only (`USACO`, `AtCoder`), and a division or contest goes to `tags`. `generate_problem_catalog.py --check` tests this.

## Generated

| File | Written by | Read by |
| --- | --- | --- |
| `problem-catalog.json` | `generate_problem_catalog.py`, from the solved notes | the Problem Finder, ladders, note indexes, problem lists |
| `external-problem-catalog.json` | `generate_problem_catalog.py`, from the pools and the topic ladders | the Problem Finder, the USACO page |
| `topic-catalog.json` | `generate_problem_catalog.py`, from the topic resources | the topic cards of the Problem Finder |
| `repo-problem-catalog.csv`, `external-problem-catalog.csv` | `generate_problem_catalog.py` | people: the same lists as spreadsheets |
| `cses-index.json` | `build_cses_index.py`, from `cses-tasks.json`, topic pages and notes | the CSES coverage page |
| `vnoj-index.json` | `build_vnoj_index.py`, from the VNOI Wiki | the contest builders and checks |

`summaries-incoming/` is a git-ignored inbox for `merge_summaries.py`.
