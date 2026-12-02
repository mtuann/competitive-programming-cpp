# web/ — Astro + Starlight site

The bilingual site, deployed to GitHub Pages on every push to `main`. Every page is an MDX file in this folder: edit it here. Plans and authoring rules are site pages under `src/content/docs/docs/` (Astro Migration Plan, Topic Template, Topic Review Standard).

## Run

```bash
cd web
npm ci
npm run dev      # http://localhost:4321/competitive-programming-cpp/
npm test         # visualizer model tests (vitest)
npm run check    # type check
npm run build    # static site in web/dist/
```

## Layout

| Path | What |
| --- | --- |
| `src/content/docs/` | English pages (`.mdx`), the source of truth |
| `src/sidebar.json` | sidebar tree (English labels; Vietnamese group labels in `astro.config.mjs`) |
| `src/content/docs/vi/` | Vietnamese pages, same paths under `/vi/` |
| `src/content/i18n/{en,vi}.json` | UI strings for our components (`cp.*` keys) |
| `src/i18n/glossary.yml` | English → Vietnamese terminology for translators |
| `src/components/viz/kit/` | shared visualizer Player (controls, keyboard, code panel, variables, captions) |
| `src/components/viz/<name>/` | one visualizer: `<name>.ts` (step generator + messages), `<Name>Viz.svelte` (drawing), `<name>.test.ts` |
| `src/components/teaching/` | `Hint`, `ProblemList`, `TeacherNote`, `CodeFromFile` |
| `src/components/diagrams/` | `Diagram` (concept flows / choosers, text in `specs.ts`) and `TopicTaxonomy` |
| `src/components/finder/` | Problem Finder island (reads `data/*-catalog.json`) |
| `src/components/overrides/PageTitle.astro` | title + level / difficulty / time / prerequisite badges + translation notice |

## Writing a page

Front matter fields beyond Starlight's: `level` (0-5), `difficulty` (`intro` / `core` / `advanced` / `expert`), `estimatedMinutes`, `prerequisites` (route slugs), `templates` (repo paths), `review` (see the Topic Review Standard page). Components (import with the `~/` alias):

```mdx
import CodeFromFile from '~/components/teaching/CodeFromFile.astro';
import Hint from '~/components/teaching/Hint.astro';
import ArrayStrip from '~/components/viz/kit/ArrayStrip.svelte';  // static figure, no client: directive

<CodeFromFile path="templates/data-structures/fenwick-point-prefix.cpp" mark="22-26" />
<Hint n={1}>First hint</Hint>
<Hint solution>Full solution idea</Hint>
```

`CodeFromFile` reads any `.cpp` under `templates/` or `solutions/` and the test scripts `scripts/*.sh` / `scripts/*.bat`. A topic's testing section shows the problem's kit, which is C++ only: `<name>.brute.cpp`, `<name>.gen.cpp` (`./gen <seed> [small|edge|max]`: random small input, the k-th edge case listed at the top of the file, an input at the real limits) and `<name>.check.cpp` when several answers are valid, run with `scripts/stress.sh` (Windows: `scripts/stress.bat`) or `python3 scripts/run_cpp_tests.py <folder> [--max 3]`. Generated tests are never committed.

Teacher notes (`<TeacherNote>`) are hidden unless the page is opened once with `?teacher=1` (turn off with `?teacher=0`).

## Adding a visualizer

1. Write the algorithm as a generator yielding `Step<State>` (`state`, `line`, `msg`, `vars`) in `src/components/viz/<name>/<name>.ts`, with `messages.en` and `messages.vi`.
2. Draw `state` in a Svelte component wrapped in `<Player>`; read code from `templates/` with a `?raw` import so the code panel matches the repo.
3. Test the generator against a brute force in `<name>.test.ts`; the test also checks both languages have every message.
4. Use it in a page with `<NameViz client:visible lang="en" />` (`lang="vi"` in Vietnamese pages).

## Translating a page

1. Copy the English page to the same path under `src/content/docs/vi/` and translate it following `src/i18n/glossary.yml`.
2. Add `translation: { sourceHash: <hash>, status: draft }` to the front matter. Get the hash with `python3 scripts/translation_status.py --hash web/src/content/docs/<page>.mdx`.
3. After review, set `status: reviewed`. When the English page changes later, the Vietnamese page shows an "outdated" banner and `python3 scripts/translation_status.py` lists it.

## Generated pages

`docs/problem-index.mdx`, `docs/external-problem-index.mdx` and `docs/topic-maps/**` are written by `python3 scripts/generate_problem_catalog.py` from `data/*.json` and the practice notes; do not edit them by hand.
