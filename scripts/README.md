# Scripts

Run every script from the repo root. Each file starts with a description of its options (`--help` works for most of them).
Before a pull request, one command runs all fast checks: `python3 scripts/check_all.py`.

## Checks

Read-only, except `generate_problem_catalog.py --check`, which regenerates the catalogs and fails when a file changes.

| Script | Checks | Runs in CI |
| --- | --- | --- |
| `check_all.py` | everything marked "check_all" below, in one command | pages, web-check |
| `lint_topics.py --strict` | levels, prerequisites, structure of the topic pages | check_all |
| `lint_notes.py --strict` | metadata, sections and hints of the solved notes (uses `note_solution_blocks.py`) | check_all |
| `build_sidebar.py --check` | the generated sidebar groups | check_all |
| `generate_problem_catalog.py --check` | problem data, generated catalogs, a summary for every ladder problem | check_all |
| `consistency/build_ladders.py --check` | ladder pages match their topics | check_all |
| `consistency/check_hubs.py --stdout` | hub pages only route | check_all |
| `consistency/areas.py` | every topic is in one area of `web/src/lib/levels.json` | check_all |
| `run_cpp_tests.py` | compiles the C++ files, runs samples, stress tests and checkers; `--max` for inputs at the limits | cpp-check |
| `cpp_changed_targets.py` | lists the C++ files a change affects, for `run_cpp_tests.py` | cpp-check |
| `translation_status.py`, `review_status.py` | which pages are outdated or not reviewed (report only) | pages, web-check |
| `check_internal_links.py`, `perf_budget.py` | links and page weight of the built site (`web/dist`) | pages, web-check |
| `check_external_links.py` | external links of the built site | link-check (weekly) |
| `new_topic.py --check <area>/<slug>` | steps still missing for a new topic | no |

`stress.sh` and `stress.bat` are the contest-side stress testers (Linux / macOS and Windows) that readers use too.

## Generators

| Script | Reads | Writes |
| --- | --- | --- |
| `generate_problem_catalog.py` | solved notes, topic ladders, `data/*.json` sources | the generated catalogs in `data/` (see [data/README.md](../data/README.md)) |
| `build_sidebar.py` | `web/src/lib/levels.json`, front matter | the Learn and notebook groups of `web/src/sidebar.json` |
| `consistency/build_ladders.py` | topic pages | the ladder pages `practice/ladders/<area>/<topic>.mdx`, EN and VI |
| `build_cses_index.py` | `data/cses-tasks.json`, topic pages, notes | `data/cses-index.json` |
| `build_vnoj_index.py` | the public VNOI Wiki repository (network) | `data/vnoj-index.json` |
| `usaco_guide_tags.py` | a downloaded copy of the USACO Guide problem list | missing topics in `data/usaco-index.json` |
| `contests/build_*.py` | official contest sites (network, cached in `.cache/`) | `data/contests/<series>.json` |
| `contests/apply_topics.py` | a batch of topic mappings | the topics in `data/contests/<series>.json` |
| `consistency/merge_summaries.py` | `data/summaries-incoming/*.json` | `data/problem-summaries.json` |
| `build_handouts.mjs` | `data/handouts.json`, the built site | printable PDFs |
| `showcase/` | the running dev server | README pictures, see [showcase/README.md](showcase/README.md) |

## Maintainer reports

They look for possible mistakes, so a finding needs a human decision, and CI does not run them. Findings go to
`build/reports/findings/` (git-ignored). Set the environment variable `CP_REPORTS` to use another folder, or add `--stdout`
where the script has it.

| Script (in `consistency/`) | Looks for |
| --- | --- |
| `check_en_vi.py` | numbers, formulas, code or links that differ between a page and its Vietnamese twin |
| `check_samples.py` | samples on pages and in kits that differ from the saved statements |
| `check_code_text.py` | prose that does not agree with the code file it describes |
| `check_render.py` | math or markup that did not render |
| `check_link_text.py` | links whose text is not the title of the target page |
| `check_notebook.py` | hot sheets, cheatsheets and workflows against the notebook standard |
| `check_tiers.py` | tiers in notes and pools that differ from the topic's ladder |
| `cross_page.py` | one problem shown in different ways on different pages |
| `link_mentions.py` | problems named in the text without a link |
| `lint_consistency.py`, `survey.py` | wording, notation and labels (rules in `rules.json`) |
| `statement_math_scan.py` | formulas typed as plain text in the saved statements |

`us_spelling.py` converts British to American spelling, and `katex_scan.py` finds non-ASCII characters inside formulas.

## Review-round tools

Used by the maintainer in the large review rounds; they expect the reports folder and the private `statements/` cache.

- `consistency/build_sheets.py`, `consistency/prefetch_round.py`, `consistency/problem_refs.py`: one work sheet per topic, and the statements a round needs.
- `statement_cache/`: saves problem statements locally, see [statement_cache/README.md](statement_cache/README.md).
- `consistency/move_summaries.py`, `consistency/statement_same_words.py`: finished jobs of the merged pass (summaries moved from pages to the store; rebuilt statements compared with the old copy).
- `normalize_tiers.py`: a finished one-time job (ladder tiers from ratings). Do not run it again without a reason; `consistency/check_tiers.py` reports differences.

Shared modules, not commands: `tier_rule.py`, `consistency/common.py`, `consistency/problem_url_map.py`, `contests/common.py`.
