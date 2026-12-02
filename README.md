# competitive-programming-cpp

A C++ algorithms and competitive programming curriculum that ties together theory, clean implementation, and deliberate practice.

This repo is meant to be more than a template dump and more than a solutions archive. The goal is a source-backed learning path shaped by strong university algorithms courses, major contest systems, and practical community references.

Project site: [mtuann.github.io/competitive-programming-cpp](https://mtuann.github.io/competitive-programming-cpp/)

If you want one guided first door instead of browsing sections, start with [Start Here](https://mtuann.github.io/competitive-programming-cpp/docs/start-here/).
If you want the repo organized by routes instead of folders, open the [Route Map](https://mtuann.github.io/competitive-programming-cpp/docs/route-map/).

## Repo Taxonomy At A Glance

This figure shows the repo's deep algorithm surface in one view, grouped by family instead of by folder listing.

The whole map is on the site as a clickable page: [Deep Topic Taxonomy](https://mtuann.github.io/competitive-programming-cpp/docs/deep-topic-taxonomy/).

If you want the full page version with scope notes, open [Deep Topic Taxonomy](https://mtuann.github.io/competitive-programming-cpp/docs/deep-topic-taxonomy/).

## Support

If this repo helps your training or saves you time, you can support the project here:

[Support competitive-programming-cpp](https://thanksalot.netlify.app/)

## Start Here

| If you are... | Start with | Goal |
| --- | --- | --- |
| New to competitive programming | [Start Here](https://mtuann.github.io/competitive-programming-cpp/docs/start-here/) | Build C++ fluency, asymptotics, and the core toolkit without self-routing too early |
| Comfortable with basics but inconsistent in contests | [Route Map](https://mtuann.github.io/competitive-programming-cpp/docs/route-map/) + [Practice](https://mtuann.github.io/competitive-programming-cpp/practice/) | Turn weak topics into focused ladder/note loops and start retrieval work |
| Preparing for `USACO` / olympiad-style contests | [Contest Playbooks](https://mtuann.github.io/competitive-programming-cpp/practice/contest-playbooks/) + [Practice](https://mtuann.github.io/competitive-programming-cpp/practice/) | Train topic by topic, then move into solo-track drills and archive follow-up |
| Preparing for `ICPC` / team contests | [Contest Playbooks](https://mtuann.github.io/competitive-programming-cpp/practice/contest-playbooks/) + [Practice](https://mtuann.github.io/competitive-programming-cpp/practice/) | Build breadth, switching, and one-machine/team workflows |
| Contributing content later | [Topic Template](https://mtuann.github.io/competitive-programming-cpp/docs/topic-template/) + [Content Blueprint](https://mtuann.github.io/competitive-programming-cpp/docs/content-blueprint/) | Follow one stable teaching format instead of adding ad hoc notes |

## Curriculum Map By Level

The repo uses `curriculum levels` as the content-progression language.

This is separate from the learner `Stage 1-4` route model used in [Start Here](https://mtuann.github.io/competitive-programming-cpp/docs/start-here/) and the [Route Map](https://mtuann.github.io/competitive-programming-cpp/docs/route-map/).

| Curriculum level | Main focus | Typical folders |
| --- | --- | --- |
| `Level 0` | Foundations: C++ workflow, STL, asymptotics, proof habits, sorting, binary search, prefix ideas | `topics/foundations/` |
| `Level 1` | Core data structures and query/update tools | `topics/data-structures/` |
| `Level 2` | Graphs and dynamic programming as contest core | `topics/graphs/`, `topics/dp/` |
| `Level 3` | Math, combinatorics, strings, and geometry for broader coverage | `topics/math/`, `topics/combinatorics/`, `topics/strings/`, `topics/geometry/` |
| `Level 4` | Advanced algorithms and theory | `topics/advanced/` |
| `Level 5` | Contest engineering: notebooks, drills, workflows, and upsolving discipline | `notebook/`, `practice/contest-playbooks/` |

Contest tracks such as `USACO`, `IOI/OI`, and `ICPC` sit on top of these levels. They change emphasis, not the core learning path.

## How This Repo Works

- [Learning Areas](https://mtuann.github.io/competitive-programming-cpp/topics/): layered topic tutorials and area hubs
- [Practice](https://mtuann.github.io/competitive-programming-cpp/practice/): topic-first ladders, mixed rounds, and contest playbooks
- [Route Map](https://mtuann.github.io/competitive-programming-cpp/docs/route-map/): pick the next door by level, bottleneck, or contest goal
- [Explore](https://mtuann.github.io/competitive-programming-cpp/docs/explore/): topic maps, indexes, and research-backed coverage lookup
- [Problem Index](https://mtuann.github.io/competitive-programming-cpp/docs/problem-index/): current solved problem notes mapped back to their learning hubs
- [External Problem Index](https://mtuann.github.io/competitive-programming-cpp/docs/external-problem-index/): curated official and trusted problems grouped by topic, microtopic, and contest track
- [Topic Maps](https://mtuann.github.io/competitive-programming-cpp/docs/topic-maps/): trusted learning sources, practice and follow-up sources, and repo coverage for each subtopic
- [Build Kit](https://mtuann.github.io/competitive-programming-cpp/docs/build-kit/): templates, notebook pages, and debugging workflows
- [Templates](https://mtuann.github.io/competitive-programming-cpp/template-library/): reusable contest-ready code
- [Notebook](https://mtuann.github.io/competitive-programming-cpp/notebook/): dense reference material for contest use
- [Source Map](https://mtuann.github.io/competitive-programming-cpp/docs/source-map/): the research appendix behind the curriculum choices

Each mature topic page should help a reader answer the whole learning loop, not just the definition:

1. `When should I think of this idea?`
2. `What is the naive baseline, and why is it too slow or too weak?`
3. `Why is the optimized algorithm correct?`
4. `Which variant should I choose?`
5. `What is the clean C++ pattern?`
6. `What should I solve next?`

The source of truth for finished topic pages is the [Topic Template](https://mtuann.github.io/competitive-programming-cpp/docs/topic-template/), and every page is checked against the [Topic Review Standard](https://mtuann.github.io/competitive-programming-cpp/docs/authoring/topic-review-standard/) before it is marked reviewed.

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

Run the same check locally (use `CXX=g++-14` or similar on macOS to cover the GCC-only PBDS files):

```bash
python3 scripts/run_cpp_tests.py                 # everything
python3 scripts/run_cpp_tests.py solutions/graphs  # one subtree
```

## References And Standards

The curriculum is grounded in public official sources current through `April 22, 2026`, including university algorithms syllabi, official contest documents, and major CP references.

Freshness-sensitive external links and workflow recommendations in learner-facing docs were last reviewed on `April 24, 2026`.

- Research appendix: [docs/source-map.md](https://mtuann.github.io/competitive-programming-cpp/docs/source-map/)
- Maintainer plan: [docs/content-blueprint.md](https://mtuann.github.io/competitive-programming-cpp/docs/content-blueprint/)
- Topic-page contract: [docs/topic-template.md](https://mtuann.github.io/competitive-programming-cpp/docs/topic-template/)
- Roadmap and backlog: [docs/roadmap.md](https://mtuann.github.io/competitive-programming-cpp/docs/roadmap/)

This repo is still growing from scaffold to full curriculum, so the highest-value work is not adding more philosophy pages. It is writing stronger topic pages, cleaner templates, and better practice ladders.

## License

Code (`templates/`, `solutions/`, `scripts/`, site code) is released under the [MIT License](LICENSE). Written content (topic pages, practice notes, notebook, docs, translations) is released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [LICENSE](LICENSE) for details.
