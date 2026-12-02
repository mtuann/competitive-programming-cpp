# web/ — Astro + Starlight site (pilot)

The new bilingual site. See [docs/astro-migration-plan.md](../docs/astro-migration-plan.md) for the plan and status. The MkDocs site is still the live one until the Phase 3 switchover.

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
| `src/content/docs/` | English pages (`.mdx`), same routes as the current site |
| `src/content/docs/vi/` | Vietnamese pages, same paths under `/vi/` |
| `src/content/i18n/{en,vi}.json` | UI strings for our components (`cp.*` keys) |
| `src/i18n/glossary.yml` | English → Vietnamese terminology for translators |
| `src/components/viz/kit/` | shared visualizer Player (controls, keyboard, code panel, variables, captions) |
| `src/components/viz/<name>/` | one visualizer: `<name>.ts` (step generator + messages), `<Name>Viz.svelte` (drawing), `<name>.test.ts` |
| `src/components/teaching/` | `Hint`, `ProblemList`, `TeacherNote`, `CodeFromFile`, `VizPending` |
| `src/components/overrides/PageTitle.astro` | title + level / difficulty / time / prerequisite badges + translation notice |

## Writing a page

Front matter fields beyond Starlight's: `level` (0-5), `difficulty` (`intro` / `core` / `advanced` / `expert`), `estimatedMinutes`, `prerequisites` (route slugs), `templates` (repo paths). Components:

```mdx
import CodeFromFile from '../../../../components/teaching/CodeFromFile.astro';
import Hint from '../../../../components/teaching/Hint.astro';

<CodeFromFile path="templates/data-structures/fenwick-point-prefix.cpp" mark="22-26" />
<Hint n={1}>First hint</Hint>
<Hint solution>Full solution idea</Hint>
```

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

## Converting pages from the MkDocs tree

```bash
python3 scripts/migrate_to_astro.py topics/data-structures/fenwick-tree/README.md
```

It rewrites links, copies images, escapes MDX-unsafe text, maps ported visualizers, and derives `level` / `prerequisites`. Pages edited by hand in `web/` should not be re-converted.
