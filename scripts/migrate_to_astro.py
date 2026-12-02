#!/usr/bin/env python3
"""Convert MkDocs Markdown pages into Starlight MDX pages under web/src/content/docs/.

Usage:
    python3 scripts/migrate_to_astro.py docs/start-here.md topics/data-structures/fenwick-tree/README.md
    python3 scripts/migrate_to_astro.py --all          # every page MkDocs would publish (Phase 2)

What it does, per page:
- the first `# H1` becomes front matter `title`; the first paragraph becomes `description`
- curriculum front matter: `level` from the area, `prerequisites` from the "## Prerequisites" section
- relative `.md` links become route links; links to pages not migrated yet point at the live MkDocs site
- links to other repo files (templates, solutions) point at GitHub
- images are copied to web/src/assets/ and re-pointed
- legacy visualizer <div data-X-visualizer> blocks become <XViz/> islands when ported, else <VizPending/>
- MDX-unsafe text outside code and math is escaped: { } < and HTML comments

Routes match the current site exactly (`topics/a/b/README.md` -> `/topics/a/b/`), so URLs do not change.
"""

from __future__ import annotations

import argparse
import posixpath
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
CONTENT = WEB / "src" / "content" / "docs"
ASSETS = WEB / "src" / "assets"
LIVE_SITE = "https://mtuann.github.io/competitive-programming-cpp/"
GITHUB_BLOB = "https://github.com/mtuann/competitive-programming-cpp/blob/main/"
SOURCE_DIRS = ["docs", "topics", "practice", "notebook"]

# Visualizers already rebuilt on the web/ visualizer kit: legacy data attribute -> (component, import path from content root)
PORTED_VISUALIZERS = {
    "fenwick": ("FenwickViz", "components/viz/fenwick/FenwickViz.svelte"),
    "binary-search": ("BinarySearchViz", "components/viz/binary-search/BinarySearchViz.svelte"),
    "two-pointers": ("TwoPointersViz", "components/viz/two-pointers/TwoPointersViz.svelte"),
    "segment-tree": ("SegmentTreeViz", "components/viz/segment-tree/SegmentTreeViz.svelte"),
    "digit-dp": ("DigitDpViz", "components/viz/digit-dp/DigitDpViz.svelte"),
    "broken-profile": ("BrokenProfileViz", "components/viz/broken-profile/BrokenProfileViz.svelte"),
    "lazy-segment-tree": ("LazySegmentTreeViz", "components/viz/lazy-segment-tree/LazySegmentTreeViz.svelte"),
    "euler-tour": ("EulerTourViz", "components/viz/euler-tour/EulerTourViz.svelte"),
    "bfs-dfs": ("BfsDfsViz", "components/viz/bfs-dfs/BfsDfsViz.svelte"),
    "lowlink": ("LowlinkViz", "components/viz/lowlink/LowlinkViz.svelte"),
    "max-flow": ("MaxFlowViz", "components/viz/max-flow/MaxFlowViz.svelte"),
    "gaussian": ("GaussianViz", "components/viz/gaussian/GaussianViz.svelte"),
    "aho": ("AhoViz", "components/viz/aho/AhoViz.svelte"),
    "sam": ("SamViz", "components/viz/sam/SamViz.svelte"),
    "fft": ("FftViz", "components/viz/fft/FftViz.svelte"),
    "problem-finder": ("ProblemFinder", "components/finder/ProblemFinder.svelte"),
}

# Concept diagrams rebuilt as theme-aware components (replace docs/assets/figures/mermaid/<name>.svg).
DIAGRAMS = set(
    re.findall(r"^\t'([a-z0-9-]+)': \{", (Path(__file__).resolve().parents[1] / "web/src/components/diagrams/specs.ts").read_text(), re.M)
)

AREA_LEVEL = {
    "foundations": 0,
    "data-structures": 1,
    "graphs": 2,
    "dp": 2,
    "greedy": 2,
    "math": 3,
    "combinatorics": 3,
    "strings": 3,
    "geometry": 3,
    "advanced": 4,
}

HTML_TAGS = {
    "a", "abbr", "b", "br", "button", "code", "details", "div", "em", "h1", "h2", "h3", "h4", "h5", "h6",
    "hr", "i", "img", "kbd", "label", "li", "ol", "option", "p", "pre", "s", "select", "small", "span",
    "strong", "sub", "summary", "sup", "table", "tbody", "td", "th", "thead", "tr", "u", "ul",
}
VOID_TAGS = {"br", "hr", "img"}


# ---------------------------------------------------------------- routes


ROOT_PAGES = {
    "README.md": "project-readme",
    "project-readme.md": "project-readme",
    "docs/project-readme.md": "project-readme",
    "template-library.md": "template-library",
    "docs/site-home.md": "",
}


def route_of(rel: str) -> str:
    """Repo-relative .md path -> route without slashes, e.g. 'topics/ds/fenwick-tree'."""
    if rel in ROOT_PAGES:
        return ROOT_PAGES[rel]
    p = Path(rel)
    if p.name in ("README.md", "index.md"):
        return str(p.parent).replace("\\", "/")
    return str(p.with_suffix("")).replace("\\", "/")


def content_path(route: str, locale: str | None = None) -> Path:
    base = CONTENT / locale if locale else CONTENT
    return base / f"{route}.mdx"


def relative_route(from_route: str, to_route: str, fragment: str = "") -> str:
    rel = posixpath.relpath(to_route or ".", from_route or ".")
    rel = "./" if rel == "." else rel + "/"
    return rel + fragment


# ---------------------------------------------------------------- protected regions


def split_protected(text: str) -> list[tuple[bool, str]]:
    """Split into (is_protected, chunk). Protected: fenced code, inline code, $$ math $$, $ math $."""
    pattern = re.compile(
        r"(^(?P<fence>```|~~~)[^\n]*\n.*?^(?P=fence)[ \t]*$)"  # fenced code
        r"|(\$\$.+?\$\$)"  # display math
        r"|(`+)(?:.+?)\4"  # inline code (matching backtick run)
        r"|((?<![\\$\w])\$(?=\S)[^$\n]+?(?<=\S)\$(?![\w$]))",  # inline math
        re.S | re.M,
    )
    out: list[tuple[bool, str]] = []
    pos = 0
    for m in pattern.finditer(text):
        if m.start() > pos:
            out.append((False, text[pos : m.start()]))
        out.append((True, m.group(0)))
        pos = m.end()
    if pos < len(text):
        out.append((False, text[pos:]))
    return out


def escape_mdx(chunk: str) -> str:
    chunk = re.sub(r"<!--(.*?)-->", lambda m: "{/*" + m.group(1).replace("*/", "* /") + "*/}", chunk, flags=re.S)
    chunk = re.sub(r"<(https?://[^>\s]+)>", r"[\1](\1)", chunk)

    def lt(m: re.Match[str]) -> str:
        name = m.group(1)
        if name in HTML_TAGS or name in KNOWN_COMPONENTS:
            return m.group(0)
        return "&lt;" + m.group(0)[1:]

    # escape braces that are not our MDX comments
    parts = re.split(r"(\{/\*.*?\*/\})", chunk, flags=re.S)
    for i in range(0, len(parts), 2):
        parts[i] = parts[i].replace("{", "\\{").replace("}", "\\}")
        parts[i] = re.sub(r"</?([A-Za-z][\w-]*)", lt, parts[i])
        parts[i] = re.sub(r"<(?![/A-Za-z!])", "&lt;", parts[i])
        for tag in VOID_TAGS:
            parts[i] = re.sub(rf"<{tag}(\s[^>]*?)?(?<!/)>", lambda m, t=tag: f"<{t}{m.group(1) or ''} />", parts[i])
    return "".join(parts)


KNOWN_COMPONENTS = {"VizPending", "Hint", "TeacherNote", "ProblemList", "CodeFromFile", "Aside", "Diagram", "TopicTaxonomy"} | {
    comp for comp, _ in PORTED_VISUALIZERS.values()
}


# ---------------------------------------------------------------- page conversion


class Converter:
    def __init__(self, sources: list[str]):
        self.sources = set(sources)
        self.routes = {route_of(s) for s in sources}
        existing = {p.relative_to(CONTENT).with_suffix("").as_posix() for p in CONTENT.rglob("*.mdx")} if CONTENT.exists() else set()
        self.routes |= {r for r in existing if not r.startswith("vi/")}
        self.warnings: list[str] = []

    def link(self, src_rel: str, target: str) -> str:
        if re.match(r"^[a-z]+:|^#|^//", target):
            return target
        path, _, frag = target.partition("#")
        frag = f"#{frag}" if frag else ""
        resolved = posixpath.normpath(posixpath.join(posixpath.dirname(src_rel), path))
        here = route_of(src_rel)
        if resolved.endswith(".md"):
            resolved_route = route_of(resolved)
            if not (ROOT / resolved).exists():
                self.warnings.append(f"{src_rel}: broken link {target}")
            if resolved_route in self.routes or resolved_route == "":
                return relative_route(here, resolved_route, frag)
            return LIVE_SITE + resolved_route + "/" + frag
        if (ROOT / resolved).is_dir():
            return GITHUB_BLOB.replace("/blob/", "/tree/") + resolved + frag
        return GITHUB_BLOB + resolved + frag

    def image(self, src_rel: str, target: str, out_file: Path) -> str:
        if re.match(r"^[a-z]+:", target):
            return target
        resolved = posixpath.normpath(posixpath.join(posixpath.dirname(src_rel), target))
        src = ROOT / resolved
        if not src.exists():
            self.warnings.append(f"{src_rel}: missing image {target}")
            return target
        dst = ASSETS / resolved
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        return "~/" + dst.relative_to(WEB / "src").as_posix()

    def visualizers(self, text: str, src_rel: str, used: set[str]) -> str:
        out, pos = [], 0
        opener = re.compile(
            r'^<div (?:class="visual-card" data-([a-z0-9-]+)-visualizer|id="(problem-finder)-root"[^>]*)>\s*$', re.M
        )
        while (m := opener.search(text, pos)):
            depth, i = 0, m.start()
            tag = re.compile(r"<div\b|</div>")
            for t in tag.finditer(text, m.start()):
                depth += 1 if t.group(0) == "<div" else -1
                if depth == 0:
                    i = t.end()
                    break
            name = m.group(1) or m.group(2)
            out.append(text[pos : m.start()])
            if name in PORTED_VISUALIZERS:
                comp = PORTED_VISUALIZERS[name][0]
                used.add(comp)
                out.append(f"<{comp} client:visible lang={{LANG}} />")
            else:
                used.add("VizPending")
                out.append(f'<VizPending href="{LIVE_SITE}{route_of(src_rel)}/" />')
            pos = i
        out.append(text[pos:])
        return "".join(out)

    def convert(self, src_rel: str) -> Path:
        raw = (ROOT / src_rel).read_text(encoding="utf-8")
        route = route_of(src_rel)
        out_file = content_path(route)

        m = re.search(r"^# (.+)$", raw, re.M)
        title = m.group(1).strip() if m else Path(route).name.replace("-", " ").title()
        if src_rel == "README.md":
            title = "Project Overview"
        body = raw[m.end() :] if m else raw
        body = body.lstrip("\n")

        used: set[str] = set()
        body = self.visualizers(body, src_rel, used)

        pieces = []
        for protected, chunk in split_protected(body):
            if protected:
                pieces.append(chunk)
                continue

            def diagram(mm: re.Match) -> str:
                name = Path(mm.group(2)).stem
                if name not in DIAGRAMS:
                    return mm.group(0)
                used.add("Diagram")
                return f"DIAGRAMPLACEHOLDER{name}DIAGRAMPLACEHOLDER"

            chunk = re.sub(r"!\[([^\]]*)\]\(([^)\s]*figures/mermaid/[^)\s]+\.svg)\)", diagram, chunk)
            if re.search(r"^!\[[^\]]*\]\([^)\s]*figures/deep-topic-taxonomy\.svg\)[ \t]*$", chunk, re.M):
                used.add("TopicTaxonomy")
                chunk = re.sub(r"^!\[[^\]]*\]\([^)\s]*figures/deep-topic-taxonomy\.svg\)[ \t]*$", "TAXONOMYPLACEHOLDER", chunk, flags=re.M)
            chunk = re.sub(
                r"!\[([^\]]*)\]\(([^)\s]+)\)",
                lambda mm: f"![{mm.group(1)}]({self.image(src_rel, mm.group(2), out_file)})",
                chunk,
            )
            chunk = re.sub(
                r"(?<!!)\[([^\]]+)\]\(([^)\s]+)\)",
                lambda mm: f"[{mm.group(1)}]({self.link(src_rel, mm.group(2))})",
                chunk,
            )
            chunk = escape_mdx(chunk)
            chunk = chunk.replace("TAXONOMYPLACEHOLDER", "<TopicTaxonomy />")
            chunk = re.sub(r"DIAGRAMPLACEHOLDER([a-z0-9-]+)DIAGRAMPLACEHOLDER", r'<Diagram name="\1" />', chunk)
            pieces.append(chunk)
        body = "".join(pieces)
        body = body.replace("lang=\\{LANG\\}", 'lang="en"')

        fm = [f"title: {yaml_str(title)}"]
        # Generated pages are edited at their MkDocs source until the Phase 3 switchover.
        fm.append(f"editUrl: {yaml_str('https://github.com/mtuann/competitive-programming-cpp/edit/main/' + src_rel)}")
        desc = first_paragraph(raw[m.end() :] if m else raw)
        if desc:
            fm.append(f"description: {yaml_str(desc)}")
        parts = route.split("/")
        if parts[0] == "topics" and len(parts) >= 3:
            level = AREA_LEVEL.get(parts[1])
            if level is not None:
                fm.append(f"level: {level}")
            prereqs = self.prerequisites(raw, src_rel)
            if prereqs:
                fm.append("prerequisites:")
                fm.extend(f"  - {p}" for p in prereqs)

        imports = []
        for comp in sorted(used):
            if comp in dict(PORTED_VISUALIZERS.values()):
                path = dict(PORTED_VISUALIZERS.values())[comp]
                imports.append(f"import {comp} from '{relative_import(out_file, path)}';")
            elif comp == "TopicTaxonomy":
                imports.append(f"import TopicTaxonomy from '{relative_import(out_file, 'components/diagrams/TopicTaxonomy.astro')}';")
            elif comp == "Diagram":
                imports.append(f"import Diagram from '{relative_import(out_file, 'components/diagrams/Diagram.astro')}';")
            elif comp == "VizPending":
                imports.append(f"import VizPending from '{relative_import(out_file, 'components/teaching/VizPending.astro')}';")

        text = "---\n" + "\n".join(fm) + "\n---\n\n"
        if imports:
            text += "\n".join(imports) + "\n\n"
        text += body.rstrip() + "\n"
        out_file.parent.mkdir(parents=True, exist_ok=True)
        out_file.write_text(text, encoding="utf-8")
        return out_file

    def prerequisites(self, raw: str, src_rel: str) -> list[str]:
        m = re.search(r"^## Prerequisites\s*$(.*?)(?=^## )", raw, re.M | re.S)
        if not m:
            return []
        out = []
        for target in re.findall(r"\]\(([^)#\s]+\.md)(?:#[^)]*)?\)", m.group(1)):
            resolved = posixpath.normpath(posixpath.join(posixpath.dirname(src_rel), target))
            r = route_of(resolved)
            if r.startswith("topics/") and r.count("/") >= 2 and r not in out:
                out.append(r)
        return out


def relative_import(out_file: Path, path_from_src: str) -> str:
    # `~/` is the web/src alias (web/tsconfig.json), so translated pages one folder deeper can copy imports verbatim.
    return "~/" + path_from_src


def first_paragraph(text: str) -> str:
    for block in re.split(r"\n\s*\n", text):
        block = block.strip()
        if not block or block[0] in "#<|`!-*>" or block.startswith("```") or re.match(r"^\d+\.", block):
            continue
        plain = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", block)
        plain = re.sub(r"[`*_]", "", plain)
        plain = re.sub(r"\$[^$]*\$", "", plain)
        plain = " ".join(plain.split())
        if len(plain) < 20:
            continue
        if len(plain) > 200:
            cut = plain[:200].rsplit(" ", 1)[0]
            plain = cut + "…"
        return plain
    return ""


def yaml_str(s: str) -> str:
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'


def all_sources() -> list[str]:
    out = ["README.md", "template-library.md"]
    for d in SOURCE_DIRS:
        out.extend(p.relative_to(ROOT).as_posix() for p in (ROOT / d).rglob("*.md"))
    skip = {"docs/site-home.md", "docs/project-readme.md"}
    return sorted(s for s in out if s not in skip)


# ---------------------------------------------------------------- generated-page bookkeeping

MANIFEST = CONTENT / ".gitignore"
MANIFEST_HEADER = "# Generated by scripts/migrate_to_astro.py from the MkDocs tree. Do not edit these pages; edit the source .md.\n"


def read_manifest() -> set[str]:
    if not MANIFEST.exists():
        return set()
    return {line.strip().lstrip("/") for line in MANIFEST.read_text().splitlines() if line.strip() and not line.startswith("#")}


def write_manifest(paths: set[str]) -> None:
    MANIFEST.write_text(MANIFEST_HEADER + "".join(f"/{p}\n" for p in sorted(paths)))


# ---------------------------------------------------------------- sidebar from mkdocs.yml nav


def build_sidebar(conv: "Converter") -> list:
    import yaml  # PyYAML ships with MkDocs

    class Loader(yaml.SafeLoader):
        pass

    Loader.add_multi_constructor("tag:yaml.org,2002:python/", lambda loader, suffix, node: None)
    nav = yaml.load((ROOT / "mkdocs.yml").read_text(), Loader=Loader)["nav"]

    def page_slug(path: str) -> str | None:
        if path == "index.md":
            return ""  # MkDocs home (docs/site-home.md)
        rel = "README.md" if path == "project-readme.md" else path
        route = route_of(rel)
        return route if route in conv.routes else None

    def convert(items, depth: int) -> list:
        out = []
        for item in items:
            if isinstance(item, str):
                slug = page_slug(item)
                if slug is not None:
                    out.append({"slug": slug})
                continue
            for label, value in item.items():
                if isinstance(value, str):
                    if re.match(r"^[a-z]+:", value):
                        out.append({"label": label, "link": value, "attrs": {"target": "_blank"}})
                        continue
                    slug = page_slug(value)
                    if slug == "":
                        continue  # home is reachable from the site title
                    if slug is not None:
                        out.append({"label": label, "slug": slug})
                    else:
                        conv.warnings.append(f"sidebar: {value} not migrated")
                else:
                    children = convert(value, depth + 1)
                    if children:
                        out.append({"label": label, "collapsed": depth >= 1, "items": children})
        return out

    return convert(nav, 0)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pages", nargs="*")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--force", action="store_true", help="overwrite pages that already exist in web/ (they may be hand-edited)")
    args = parser.parse_args()
    pages = all_sources() if args.all else args.pages
    if not pages:
        parser.error("give pages or --all")
    conv = Converter(pages)
    previous = read_manifest()
    generated: set[str] = set()
    converted = skipped = 0
    for page in pages:
        target = content_path(route_of(page))
        rel = target.relative_to(CONTENT).as_posix()
        hand_edited = target.exists() and rel not in previous
        if hand_edited and not args.force:
            skipped += 1
            if not args.all:
                print(f"skip {page}: {target.relative_to(ROOT)} is maintained in web/ (use --force to overwrite)")
            continue
        conv.convert(page)
        converted += 1
        if not hand_edited:
            generated.add(rel)
        if not args.all:
            print(f"{page} -> {target.relative_to(ROOT)}")

    if args.all:
        for stale in previous - generated:
            (CONTENT / stale).unlink(missing_ok=True)
        write_manifest(generated)
        sidebar = build_sidebar(conv)
        out = WEB / "src" / "generated" / "sidebar.json"
        out.parent.mkdir(parents=True, exist_ok=True)
        import json

        out.write_text(json.dumps(sidebar, indent=1, ensure_ascii=False) + "\n")
        print(f"converted {converted} pages, kept {skipped} hand-maintained pages, sidebar -> {out.relative_to(ROOT)}")
    else:
        write_manifest(previous | generated)
    for w in conv.warnings:
        print("WARN", w, file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
