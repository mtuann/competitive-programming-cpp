# competitive-programming-cpp

A C++ algorithms and competitive programming curriculum that ties together theory, clean implementation, and deliberate practice.

This repo is meant to be more than a template dump and more than a solutions archive. The goal is a source-backed learning path shaped by strong university algorithms courses, major contest systems, and practical community references.

Project site: [mtuann.github.io/competitive-programming-cpp](https://mtuann.github.io/competitive-programming-cpp/)

<p align="center">
  <a href="https://mtuann.github.io/competitive-programming-cpp/"><img alt="The Algorithm Galaxy: every topic as a star; distance from the center is the level, the sector is the area, and arcs join each topic to its prerequisites" src="web/public/showcase/galaxy/galaxy.gif" width="480"></a>
</p>

New here? Open [Start Here](https://mtuann.github.io/competitive-programming-cpp/docs/start-here/): it walks you through the Level 0 pages in order and explains how levels, ladders and testing work.
The [algorithm map on the homepage](https://mtuann.github.io/competitive-programming-cpp/) shows every topic by level and area; hover a topic to see what to learn first.

## Start Here

| If you are... | Start with | Goal |
| --- | --- | --- |
| New to competitive programming | [Start Here](https://mtuann.github.io/competitive-programming-cpp/docs/start-here/) | Build C++ fluency, asymptotics, and the core toolkit without self-routing too early |
| Comfortable with basics but inconsistent in contests | [Algorithm map](https://mtuann.github.io/competitive-programming-cpp/) + [Practice](https://mtuann.github.io/competitive-programming-cpp/practice/) | Turn weak topics into focused ladder/note loops and start retrieval work |
| Preparing for `USACO` / olympiad-style contests | [Contest Playbooks](https://mtuann.github.io/competitive-programming-cpp/practice/contest-playbooks/) + [Practice](https://mtuann.github.io/competitive-programming-cpp/practice/) | Train topic by topic, then move into solo-track drills and archive follow-up |
| Preparing for `ICPC` / team contests | [Contest Playbooks](https://mtuann.github.io/competitive-programming-cpp/practice/contest-playbooks/) + [Practice](https://mtuann.github.io/competitive-programming-cpp/practice/) | Build breadth, switching, and one-machine/team workflows |
| Contributing content later | [About And Contribute](https://mtuann.github.io/competitive-programming-cpp/docs/contributing/) + [Topic Review Standard](https://mtuann.github.io/competitive-programming-cpp/docs/authoring/topic-review-standard/) | Follow one stable teaching format instead of adding ad hoc notes |

## Curriculum Map By Level

Every topic page has a `level` (0-4) set by difficulty, not by folder: a graph page can be Level 1 and a data-structure page Level 4. The definitions live in one place, [`web/src/lib/levels.json`](web/src/lib/levels.json), and drive the homepage algorithm map and the level badge on each page.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="web/public/showcase/city/topic-city-dark.png">
  <img alt="Topic City: every topic as one floor, areas as districts and levels as streets" src="web/public/showcase/city/topic-city-light.png" width="720">
</picture>

| Curriculum level | Name | What a student at this level can do | Reference points | Typical topics |
| --- | --- | --- | --- | --- |
| `Level 0` | Foundations | Write correct C++ and solve problems with brute force, sorting, binary search and prefix ideas. | USACO Bronze · Codeforces ≤ 1200 | C++, STL, sorting, binary search, prefix sums, two pointers, recursion, bit tricks |
| `Level 1` | Core toolkit | First graph traversals, first data structures beyond the STL, first dynamic programming and elementary number theory. | USACO Silver · Codeforces 1200–1600 | BFS/DFS, trees, DSU, Fenwick tree, sparse table, monotonic stack, first DP, knapsack, number theory, modular arithmetic |
| `Level 2` | Standard contest | What most contests assume you know: segment trees, LCA, shortest paths, tree/bitmask/interval DP, hashing and KMP, counting, basic geometry. | USACO Gold · Codeforces 1600–2000 | segment tree, lazy propagation, shortest paths, MST, LCA, SCC, tree/bitmask/interval/digit DP, hashing, KMP, Z, counting, basic geometry |
| `Level 3` | Advanced contest | Heavier but still common: HLD, centroid decomposition, flow and matching, suffix arrays, Aho-Corasick, FFT, treaps, persistence, Mo's algorithm, DP optimizations. | USACO Platinum · Codeforces 2000–2400 | HLD, centroid, flow, matching, 2-SAT, suffix array, Aho-Corasick, FFT/NTT, treap, persistent structures, Mo, CHT, D&C DP |
| `Level 4` | Specialist and breadth | Rare contest weapons for the hardest rounds, plus textbook and theory topics that sit off the contest track. | Codeforces 2400+ · theory beyond contests | link-cut tree, segment tree beats, suffix automaton, polynomial/FPS, slope trick, Aliens trick, plus textbook/theory breadth |

Rules for front matter: `prerequisites` lists only what a student must know first, at the same or a lower level, with no cycles; other useful links go to `related`. `python3 scripts/lint_topics.py` checks this in CI.

Levels are the only difficulty scale on the site. Contest tracks such as `USACO`, `IOI/OI`, and `ICPC` sit on top of these levels. They change emphasis, not the core learning path. Notebooks, drills and contest playbooks (the old `Level 5`) are not a level: they sit beside every level in `notebook/` and `practice/contest-playbooks/`.

## How This Repo Works

- [Learning Areas](https://mtuann.github.io/competitive-programming-cpp/topics/): layered topic tutorials and area hubs
- [Practice](https://mtuann.github.io/competitive-programming-cpp/practice/): topic-first ladders, mixed rounds, and contest playbooks
- [Start Here](https://mtuann.github.io/competitive-programming-cpp/docs/start-here/): the Level 0 order, how levels work, and the practice and testing workflow
- [Problem Finder](https://mtuann.github.io/competitive-programming-cpp/docs/problem-finder/): every solved note and curated external problem, filtered by topic, difficulty and source; pick a topic for its sources and related pages
- [Build Kit](https://mtuann.github.io/competitive-programming-cpp/docs/build-kit/): templates, notebook pages, and debugging workflows
- [Templates](https://mtuann.github.io/competitive-programming-cpp/template-library/): reusable contest-ready code
- [Notebook](https://mtuann.github.io/competitive-programming-cpp/notebook/): dense reference material for contest use
- [Source Map](https://mtuann.github.io/competitive-programming-cpp/docs/source-map/): the research appendix behind the curriculum choices
- [About And Contribute](https://mtuann.github.io/competitive-programming-cpp/docs/contributing/): how pages are written and checked, the roadmap, and the checks to run

<picture>
  <source media="(prefers-color-scheme: light)" srcset="web/public/showcase/area-tiles/area-tiles-light.gif">
  <img alt="The 10 areas as small animations: binary search, segment tree, BFS, DP table, interval scheduling, sieve, Pascal's triangle, trie, convex hull, max flow" src="web/public/showcase/area-tiles/area-tiles.gif" width="720">
</picture>

Each mature topic page should help a reader answer the whole learning loop, not just the definition:

1. `When should I think of this idea?`
2. `What is the naive baseline, and why is it too slow or too weak?`
3. `Why is the optimized algorithm correct?`
4. `Which variant should I choose?`
5. `What is the clean C++ pattern?`
6. `What should I solve next?`

The source of truth for finished topic pages is the [Topic Review Standard](https://mtuann.github.io/competitive-programming-cpp/docs/authoring/topic-review-standard/): every page is checked against it before it is marked reviewed.

## Working On The Site

The site is built with [Astro](https://astro.build) + [Starlight](https://starlight.astro.build) from `web/`. All pages are MDX files under `web/src/content/docs/` (English) and `web/src/content/docs/vi/` (Vietnamese); the sidebar is `web/src/sidebar.json`. Interactive visualizers live in `web/src/components/viz/` (see its `GUIDE.md`).

```bash
cd web
npm ci
npm run dev        # http://localhost:4321/competitive-programming-cpp/
npm test           # visualizer model tests
npm run check      # type checks
npm run build      # full static build, also validates internal links
```

Review progress (which topic pages have been checked against the review standard) and translation progress:

```bash
python3 scripts/review_status.py            # summary per area
python3 scripts/review_status.py --next 5   # next pages to review, in curriculum order
python3 scripts/translation_status.py
```

Pushing to `main` deploys the site to GitHub Pages.

## Catalog Maintenance

When you change topic metadata, problem overrides, ladder notes, or external pools, run the catalog checks before pushing:

```bash
python3 scripts/generate_problem_catalog.py --validate-only
python3 scripts/generate_problem_catalog.py --check
```

`--validate-only` checks the raw data schema and note metadata. `--check` regenerates the tracked catalog outputs and fails if anything needs to be committed.

## C++ Checks

Every `.cpp` under `templates/` and `solutions/` is compiled with `-Wall -Wextra` and AddressSanitizer / UBSan in CI. Templates carry stress tests (`templates/<area>/<name>.test.cpp`) that compare them with a brute force on random inputs. Solutions can carry sample tests next to them:

```text
solutions/strings/kmp/stringmatching.cpp
solutions/strings/kmp/stringmatching.tests/1.in
solutions/strings/kmp/stringmatching.tests/1.out   # omit for problems that accept several answers
```

Solutions with a **testing kit** also have a brute force and a C++ generator (and a checker when several answers are valid). Tests are generated on the fly and never committed:

```text
solutions/foundations/two-pointers/books.cpp
solutions/foundations/two-pointers/books.brute.cpp   # obviously correct, slow
solutions/foundations/two-pointers/books.gen.cpp     # ./gen <seed> [small|edge|max]
solutions/foundations/two-pointers/sumoftwovalues.check.cpp  # ./check <in> <sol-out> <brute-out>
```

`./gen <seed> small` prints a random small input, `./gen <k> edge` the k-th hand-picked edge case (exit code 3 after the last), `./gen <seed> max` an input at the real limits. The runner compares the solution with the brute force on every edge case and 100 small seeds; `--max N` also builds the solution with `-O2` and times it on N max inputs.

Run the same check locally (use `CXX=g++-14` or similar on macOS to cover the GCC-only PBDS files):

```bash
python3 scripts/run_cpp_tests.py                 # everything (what CI runs)
python3 scripts/run_cpp_tests.py solutions/graphs  # one subtree
python3 scripts/run_cpp_tests.py solutions/foundations --max 3 --time-limit 2
```

In a contest (no Python), the same loop is `scripts/stress.sh NAME [rounds]` (bash) or `scripts\stress.bat NAME [rounds]` (Windows), run in the folder with `NAME.cpp`, `NAME.brute.cpp` and `NAME.gen.cpp`. The generator skeleton is [templates/testing/random-gen.cpp](templates/testing/random-gen.cpp).

## References And Standards

The curriculum is grounded in public official sources (first researched on `April 22, 2026`, refreshed on `December 3, 2026`), including university algorithms syllabi, official contest documents, and major CP references.

Freshness-sensitive external links and workflow recommendations in learner-facing docs were last reviewed on `December 3, 2026` (see the [freshness audit](https://mtuann.github.io/competitive-programming-cpp/docs/roadmap/#recurring-maintenance-freshness-audit)).

- Research appendix: [Curriculum Source Map](https://mtuann.github.io/competitive-programming-cpp/docs/source-map/)
- How to contribute: [About And Contribute](https://mtuann.github.io/competitive-programming-cpp/docs/contributing/)
- Topic-page contract: [Topic Review Standard](https://mtuann.github.io/competitive-programming-cpp/docs/authoring/topic-review-standard/)
- Roadmap and backlog: [Roadmap](https://mtuann.github.io/competitive-programming-cpp/docs/roadmap/)

This repo is still growing from scaffold to full curriculum, so the highest-value work is not adding more philosophy pages. It is writing stronger topic pages, cleaner templates, and better practice ladders.

## License

Code (`templates/`, `solutions/`, `scripts/`, site code) is released under the [MIT License](LICENSE). Written content (topic pages, practice notes, notebook, docs, translations) is released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [LICENSE](LICENSE) for details.

© 2026 [Tuan Nguyen](https://mtuann.github.io/).
