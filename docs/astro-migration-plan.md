# Astro Migration Plan

- Purpose: move the site from MkDocs Material to Astro + Starlight, with bilingual content (English + Vietnamese), a shared visualizer framework, and features for classroom teaching
- Scope: site framework, content format, visualizers, i18n, teaching features, CI, and deployment. New algorithm content is tracked separately in [Content Revision Plan](content-revision-plan.md)
- Doc type: planning
- Owner: repo maintainer
- Status: active
- Last reviewed: 2026-12-01
- Canonical companion docs: [Content Revision Plan](content-revision-plan.md), [Topic Template](topic-template.md), [Visual Content Contract](visual-content-contract.md), [Visual Roadmap](visual-roadmap.md)

## Why Migrate

Measured on the current MkDocs build (2026-12-01):

| Problem | Evidence |
| --- | --- |
| The framework reaches end of life | The Material for MkDocs build prints "reaches end of life on May 5, 2027"; MkDocs 1.x is effectively unmaintained |
| Pages are heavy | The site is 163 MB for 769 pages; a typical ladder page is 200 KB, of which 173 KB (86%) is the repeated navigation tree with 505 entries |
| Search is heavy | `search_index.json` is 5 MB and must be downloaded before the first search |
| Scripts are unpinned and come from third-party CDNs | `mathjax@3`, `d3@7`, and `cytoscape@3` load from unpkg / jsdelivr with floating versions |
| Visualizers are one-off | 17 hand-written scripts (about 222 KB) with no shared controls, state model, theming, or i18n |
| No second language | Teaching Vietnamese students needs a Vietnamese locale |

Goals, in order: **content that is easy to understand, beautiful visualizations, easy interaction**, then speed and maintainability.

## Target Stack

| Concern | Choice | Notes |
| --- | --- | --- |
| Site framework | Astro + Starlight (latest stable, pinned in `package.json`) | sidebar, dark mode, accessibility, i18n, and Expressive Code built in |
| Interactive islands | Svelte 5 + D3 (only the D3 modules actually used) | hydrated with `client:visible`, so JS loads only when a visualizer scrolls into view |
| Math | `remark-math` + `rehype-katex` | rendered at build time; no MathJax download at runtime |
| Diagrams | keep the pre-rendered Mermaid SVGs; later move them to an Astro Mermaid integration | |
| Search | Pagefind (Starlight default) | chunked index per locale |
| Content | Content Collections with a zod schema | typed front matter: level, difficulty, prerequisites, estimated time, translation status |
| Package manager | npm with a committed `package-lock.json` | Node version pinned via `.nvmrc` |
| Hosting | GitHub Pages via `withastro/action` | same domain and base path as today |

## Repo Layout After Migration

```text
web/                               # the Astro project (replaces mkdocs.yml + site-docs/)
  astro.config.mjs
  package.json
  src/
    content/docs/                  # English (root locale)
      topics/...  practice/...  notebook/...  docs/...
    content/docs/vi/               # Vietnamese locale, same paths
    components/
      viz/                         # visualizer kit + one folder per visualizer
      teaching/                    # Hint, Quiz, TeacherNote, ProblemList, TopicMeta
    i18n/                          # UI strings, glossary
    content.config.ts              # collection schemas
templates/  solutions/  data/      # unchanged; pages import them
scripts/                           # migration script, catalog generator (new output target)
```

During the migration, `topics/`, `practice/`, `notebook/`, and `docs/` remain the **source of truth** for English until the switchover in Phase 3. After that, the `.mdx` files under `web/src/content/docs/` become the source.

## Phases

### Phase 0: Foundations (before any migration work)

- [x] add `LICENSE`: MIT for code, CC BY 4.0 for content
- [x] CI job `cpp-check`: compile every `.cpp` under `templates/` and `solutions/` with `g++ -std=c++17 -Wall -Wextra -fsanitize=address,undefined`
- [x] sample-test convention: `solutions/<area>/<topic>/<name>.tests/<k>.in` plus `<k>.out`, and a runner script `scripts/run_cpp_tests.py` that compiles once and diffs the output
- [x] seed sample tests: all 42 CSES-backed solutions (run-only for the 12 multi-answer problems); VN SPOJ / Codeforces / Library Checker solutions and a stress-test harness for core templates come later
- [x] quick wins while MkDocs is still live: `navigation.prune` (163 MB to 55 MB) and pinned CDN versions (MathJax 3.2.2, D3 7.9.2, Cytoscape 3.35.0)

### Phase 1: Bilingual Pilot (on a branch, 1 to 2 weeks)

- [x] scaffold Starlight in `web/` (not `site/`, which is the gitignored MkDocs output) with `en` (root) and `vi` locales, the existing color palette, and IBM Plex Sans / JetBrains Mono fonts
- [x] content schema: `level`, `difficulty`, `prerequisites`, `estimatedMinutes`, `templates`, `problems`, `translation: { sourceHash, status }`
- [x] teaching components: `TopicMeta` badges, `Hint` (progressive reveal), `ProblemList` (CSES / VNOJ / Codeforces / AtCoder chips), `TeacherNote` (hidden unless `?teacher=1`)
- [x] `CodeFromFile`: embeds `templates/**/*.cpp` through `?raw` imports, so page code always matches the repo
- [x] visualizer kit v1 (see the next section) and the Fenwick visualizer rebuilt on it, with vitest checks against a brute force
- [x] migrate 3 pages in both languages: Start Here, Fenwick Tree, Segment Tree (plus a bilingual home page); Vietnamese pages are `status: draft` until reviewed
- [x] glossary `src/i18n/glossary.yml` (about 80 terms)
- [ ] measure Lighthouse (performance, accessibility, best practices, SEO) on the pilot pages and compare with the MkDocs pages. Measured so far: JS is 31 KB on a page without visualizers and 60 KB on the Fenwick page; no console errors in a headless browser
- [ ] **decision gate:** the maintainer reviews the pilot in the browser before Phase 2

Pilot tooling added along the way: `scripts/migrate_to_astro.py` (MkDocs Markdown to MDX, skips hand-edited pages unless `--force`), `scripts/translation_status.py` (translation freshness), the `~/` import alias so translated pages copy imports verbatim, and the `web-check` CI workflow.

### Phase 2: Full Content Migration

- [x] `scripts/migrate_to_astro.py`, which converts:
  - `!!! note "Title"` admonitions to `:::note[Title]` asides
  - `\( \)` / `\[ \]` math to `$` / `$$`
  - relative `README.md` links to routes (a `topics/x/y/README.md` link becomes `/topics/x/y/`)
  - `<details>` and `md_in_html` blocks to MDX-safe markup
  - Mermaid image references to the pre-rendered SVGs
- [x] **keep every current URL**: `topics/x/y/README.md` maps to `/topics/x/y/` exactly as `use_directory_urls` does today; add redirects only for pages that genuinely move
- [x] sidebar generated from the `nav:` tree in `mkdocs.yml` on every sync (`web/src/generated/sidebar.json`); Vietnamese group labels in `astro.config.mjs`. Becomes hand-maintained at the switchover
- [ ] point `generate_problem_catalog.py` at the new content directory; keep `--validate-only` and `--check` (not needed until Phase 3: during Phase 2 the generator still writes the MkDocs tree, and the sync converts its output)
- [x] internal link checker at build time (`starlight-links-validator`; all links valid)
- [ ] external link checker as a weekly scheduled job
- [x] compare against the MkDocs build: 768 of 769 routes identical, the last one redirected; per-page word counts match (no page lost content); 44 random pages checked in a headless browser with no errors, broken images, or visible escape artifacts
- [ ] preview deploy: GitHub Pages hosts one site per repo, so the first public deploy of the Astro site is the Phase 3 switchover (or a separate host if a preview is wanted)

How Phase 2 works: the MkDocs tree stays the source of truth for English. `npm run sync` (run automatically before `dev`, `build`, and `check`) converts all 767 pages into `web/src/content/docs/`; generated pages are listed in `web/src/content/docs/.gitignore` and are not committed. Pages maintained by hand in `web/` (currently Start Here, Fenwick Tree, Segment Tree, and the home page) are never overwritten. Each generated page's "Edit page" link points at its MkDocs source.

### Phase 3: Visualizers And Switchover

- [x] port all 17 visualizers to the kit: binary search, two pointers, BFS / DFS, Fenwick, segment tree, lazy segment tree, Euler tour, lowlink, max flow, Aho-Corasick, suffix automaton, FFT, Gaussian elimination, digit DP, broken profile, problem finder, plus the taxonomy figure (design rules: `web/src/components/viz/GUIDE.md`; each visualizer has vitest checks against brute force)
- [x] replace the 8 Mermaid figures with theme-aware, translatable `<Diagram>` components (`web/src/components/diagrams/specs.ts`) and the taxonomy SVG with the clickable `<TopicTaxonomy>`
- [ ] remove `mkdocs.yml`, `site-docs/`, `docs-assets/`, `scripts/build_site_docs.py`, and the MkDocs workflow; switch `pages.yml` to Astro
- [ ] update the README and contributor docs

### Phase 4: Vietnamese Content And Teaching Features

- [ ] translate Level 0 to 2 pages first (see Translation Workflow)
- [ ] write all W6 pages from the content plan in both languages from the start
- [ ] presentation mode: `?present=1` renders the page as slides split at `##` headings, with visualizers live
- [ ] printable handouts: a print stylesheet, plus a `pdf` CI job that renders selected pages to PDF
- [ ] add VNOJ / VOI / VNOI Cup problems to `data/` and the problem lists
- [ ] later, if needed: class progress tracking (needs a backend; out of scope for now)

## Visualizer Kit

One framework for every visualizer, so they all look and behave the same, and each new one costs only its algorithm.

**Model.** An algorithm is a TypeScript generator that yields steps:

```ts
type Step<S> = {
  state: S;                  // everything the renderer needs
  line?: number;             // the active line in the C++ code panel
  msg: MessageKey;           // i18n key, e.g. "fenwick.add.climb"
  vars?: Record<string, string | number>;  // shown in the variables panel and interpolated into msg
  highlight?: string[];      // ids of the elements to emphasize
};
function* fenwickAdd(tree: number[], i: number, delta: number): Generator<Step<FenwickState>> { ... }
```

**Player (shared).**

- controls: previous, next, play / pause, speed, a scrubber that jumps to any step, and a reset button
- keyboard shortcuts: `←` / `→` step, `Space` play / pause, `Home` / `End`
- three synchronized panels: the drawing, the C++ code with the active line highlighted, and the variables
- a caption showing the current step's explanation in the page's locale
- editable input with "random" and "example from the text" presets; state is encoded in the URL so a teacher can share an exact moment
- respects `prefers-reduced-motion`; colors come from Starlight CSS variables so dark mode is correct; works on 360 px wide screens; a text alternative for screen readers

**Renderer.** A Svelte component per visualizer that takes `state` and draws with SVG (D3 scales, layouts, and transitions).

**Testing.** Generators are pure functions. Vitest checks each one against a reference implementation, for example that the final Fenwick array equals a brute-force prefix-sum build.

## Translation Workflow

1. **Glossary first.** `glossary.yml` maps each term to its Vietnamese form, e.g. `segment tree: cây phân đoạn`. The first use on each page shows both, "cây phân đoạn (segment tree)", so students can still read English editorials.
2. **Draft, then review.** An AI-drafted translation follows the glossary; the maintainer reviews it for classroom tone.
3. **Freshness check.** Each Vietnamese page stores `translation.sourceHash`, the hash of the English source it was translated from. A CI job lists pages whose source changed since then; these show an "the English version is newer" banner.
4. **Fallback.** Untranslated pages show the English content with a "Chưa có bản tiếng Việt" notice.
5. **What stays English.** Code, code comments, identifiers, problem names, and judge names.

Translation order: Start Here and Route Map; Level 0 to 2 (foundations, STL, complexity, prefix sums, binary search, two pointers, DSU, Fenwick, segment tree, BFS / DFS, shortest paths, basic DP); W6 pages (written bilingual); then the rest on demand. Practice notes and notebook hot sheets come last.

## Content Page Shape (Applies To Both Languages)

The same section order as the [Topic Template](topic-template.md), with these presentation rules:

1. Intuition first, with the visualizer near the top
2. A hand-traced example that uses **the same input** as the visualizer and the code
3. Proof sketches for correctness and running time
4. Code embedded from `templates/`
5. Exercises with progressive hints, linked to judges, Vietnamese judges included

## Performance Budget (Enforced With Lighthouse CI)

| Metric | Budget |
| --- | --- |
| HTML per page (gzip) | under 15 KB for normal pages |
| JS on a page without visualizers | under 30 KB |
| JS on a page with one visualizer | under 120 KB, loaded only when the visualizer is visible |
| Lighthouse performance / accessibility | at least 95 / 100 on the pilot pages |
| Largest contentful paint (mobile, simulated 4G) | under 2.0 s |

## Risks

| Risk | Mitigation |
| --- | --- |
| The migration script mangles edge cases (nested admonitions, math inside tables) | run it on all files, render a diff report, and fix the script rather than hand-editing pages |
| URL changes break external links | keep the same paths; CI compares the old sitemap with the new route list |
| Translation drift | the source-hash freshness check and banner |
| Starlight breaking changes (still 0.x) | pin exact versions; upgrade deliberately with a preview deploy |
| Effort spread across content and migration | content waves pause during Phase 2, except W6 pages written directly in the new format after the pilot |

## Order Of Work

Phase 0 -> Phase 1 (decision gate) -> Phase 2 -> Phase 3 -> Phase 4, interleaved with the content waves in [Content Revision Plan](content-revision-plan.md) starting with W6.
