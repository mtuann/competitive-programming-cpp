#!/usr/bin/env python3
"""Check the internal links and #anchors of the built site.

Starlight's link validator runs with errorOnRelativeLinks: false, so a relative link to a missing page or a
missing heading anchor does not fail the build. This script reads every HTML page of a built site (default
web/dist, after `cd web && npm run build`) and checks every <a href> inside <main> that points into the site:

- the target page (or file: .png, .svg, .cpp, ...) must exist in the build;
- a #fragment must be an id on the target page (any element id, so headings, figures and custom anchors count).

Links in the sidebar, header and footer are skipped (they are generated, and checked by Starlight). External
links are checked weekly by scripts/check_external_links.py.

Output: one summary line, then one line per broken target or anchor with up to three pages that use it.
Exit status 1 when anything is broken (unless --no-fail), so CI stops before deploying.

Usage:
    python3 scripts/check_internal_links.py [--dist web/dist] [--base /competitive-programming-cpp/]
        [--summary FILE] [--no-fail]
"""
from __future__ import annotations

import argparse
import html
import os
import re
import sys
from urllib.parse import unquote, urljoin, urlparse

FILE_EXT = re.compile(r"\.(png|svg|jpe?g|webp|gif|pdf|cpp|h|txt|xml|json|zip|css|js|md)$", re.I)
SKIP_SCHEMES = ("http:", "https:", "mailto:", "javascript:", "data:", "tel:")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--dist", default="web/dist", help="built site folder (default web/dist)")
    ap.add_argument("--base", default="/competitive-programming-cpp/", help="site base path (astro.config base)")
    ap.add_argument("--summary", help="append a markdown report to this file (e.g. $GITHUB_STEP_SUMMARY)")
    ap.add_argument("--no-fail", action="store_true", help="always exit 0")
    args = ap.parse_args()
    dist, base = args.dist, "/" + args.base.strip("/") + "/"
    if not os.path.isdir(dist):
        print(f"check_internal_links: no build at {dist}", file=sys.stderr)
        return 2

    pages: dict[str, str] = {}
    for root, _, files in os.walk(dist):
        for f in files:
            if f.endswith(".html"):
                p = os.path.join(root, f)
                pages["/" + os.path.relpath(p, dist).replace(os.sep, "/")] = p

    ids_cache: dict[str, set[str]] = {}

    def ids(rel: str) -> set[str]:
        if rel not in ids_cache:
            with open(pages[rel], encoding="utf-8") as fh:
                src = fh.read()
            ids_cache[rel] = {html.unescape(unquote(x)) for x in re.findall(r'\bid="([^"]+)"', src)}
        return ids_cache[rel]

    def resolve(path: str) -> str | None:
        rel = "/" + path[len(base):]
        for cand in (rel, rel.rstrip("/") + "/index.html", rel + "index.html", rel + ".html"):
            if cand in pages:
                return cand
        return None

    bad_target: dict[str, set[str]] = {}
    bad_anchor: dict[str, set[str]] = {}
    links = 0
    for rel, path in pages.items():
        with open(path, encoding="utf-8") as fh:
            src = fh.read()
        m = re.search(r"<main.*?</main>", src, re.S)
        body = m.group(0) if m else src
        here = base + rel.lstrip("/").removesuffix("index.html")
        for href in re.findall(r'<a\b[^>]*\bhref="([^"]+)"', body):
            href = html.unescape(href)
            if href.startswith(SKIP_SCHEMES):
                continue
            u = urlparse(urljoin(here, href))
            if u.scheme or u.netloc or not u.path.startswith(base):
                continue
            links += 1
            target_path = unquote(u.path)
            if FILE_EXT.search(target_path):
                if not os.path.exists(os.path.join(dist, target_path[len(base):])):
                    bad_target.setdefault(target_path, set()).add(rel)
                continue
            target = resolve(target_path)
            if target is None:
                bad_target.setdefault(target_path, set()).add(rel)
                continue
            frag = unquote(u.fragment)
            if frag and frag not in ("top", "_top") and frag not in ids(target):
                bad_anchor.setdefault(f"{target_path}#{frag}", set()).add(rel)

    head = f"pages {len(pages)}, internal links {links}, broken targets {len(bad_target)}, broken anchors {len(bad_anchor)}"
    lines = [f"TARGET {k} <- {len(v)} {sorted(v)[:3]}" for k, v in sorted(bad_target.items())]
    lines += [f"ANCHOR {k} <- {len(v)} {sorted(v)[:3]}" for k, v in sorted(bad_anchor.items())]
    print(head)
    for line in lines:
        print(line)
    if args.summary:
        with open(args.summary, "a", encoding="utf-8") as fh:
            fh.write(f"### Internal links\n\n{head}\n")
            if lines:
                fh.write("\n```\n" + "\n".join(lines[:200]) + "\n```\n")
    broken = bool(bad_target or bad_anchor)
    return 1 if broken and not args.no_fail else 0


if __name__ == "__main__":
    sys.exit(main())
