#!/usr/bin/env python3
"""Fill topics for USACO contest problems from the USACO Guide's tagged problem list.

The USACO Guide modules already give topics to the problems they list (data/usaco-index.json,
field guide_modules). Many contest problems are not in any module, but the Guide's
content/extraProblems.json tags them ("Prefix Sums", "DSU", ...). This script maps those tags to
our topic slugs and writes them into the problems' `topics` field when it is empty.

Usage:
    python3 scripts/usaco_guide_tags.py <extraProblems.json> [--dry-run]

Get the file at the commit pinned in data/usaco-index.json (sources.guide), e.g.
https://raw.githubusercontent.com/cpinitiative/usaco-guide/<commit>/content/extraProblems.json

Tags with no clear single topic (Simulation, Math, Amortized Analysis, ...) are skipped, so a
problem tagged only with them keeps an empty topic list. Curated problems keep their topics.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "data" / "usaco-index.json"
TOPICS = ROOT / "web" / "src" / "content" / "docs" / "topics"

TAG_TO_TOPIC = {
    "1DRQ": "data-structures/segment-tree",
    "BBST": "data-structures/balanced-bsts",
    "BFS": "graphs/bfs-dfs",
    "Binary Jumping": "graphs/lca",
    "Binary Search": "foundations/binary-search",
    "Bitmasks": "foundations/bit-tricks",
    "Bitwise": "foundations/bit-tricks",
    "Combinatorics": "combinatorics/counting-basics",
    "Complete Search": "foundations/recursion-backtracking",
    "Connected Components": "graphs/bfs-dfs",
    "Constructive": "advanced/constructive",
    "Convex": "geometry/convex-hull",
    "DP": "dp/foundations",
    "DSU": "data-structures/dsu",
    "Deque": "data-structures/monotonic-stack-queue",
    "Determinant": "math/gaussian-elimination",
    "Exponentiation": "math/modular-arithmetic",
    "Functional Graph": "graphs/functional-graphs",
    "Game": "math/game-theory",
    "Geometry": "geometry/vector-orientation",
    "Graphs": "graphs/bfs-dfs",
    "Greedy": "greedy/scheduling-exchange-arguments",
    "Lazy SegTree": "data-structures/lazy-segment-tree",
    "Map": "foundations/stl",
    "Matrix": "math/matrix-multiplication",
    "Modular Arithmetic": "math/modular-arithmetic",
    "Number Theory": "math/number-theory-basics",
    "PIE": "combinatorics/inclusion-exclusion",
    "PURS": "data-structures/fenwick-tree",
    "Prefix Sums": "foundations/prefix-sums",
    "Priority Queue": "data-structures/heaps-and-ordered-sets",
    "Probability": "math/probability",
    "Range DP": "dp/interval-dp",
    "Rerooting": "dp/tree-dp",
    "SegTree": "data-structures/segment-tree",
    "Set": "foundations/stl",
    "Shortest Path": "graphs/shortest-paths",
    "Small to Large": "data-structures/dsu-on-tree",
    "Sorted Set": "data-structures/heaps-and-ordered-sets",
    "Sorting": "foundations/sorting",
    "Spanning Tree": "graphs/mst",
    "Sqrt": "data-structures/sqrt-decomposition",
    "Stack": "data-structures/monotonic-stack-queue",
    "TopoSort": "graphs/scc-toposort",
    "Tree": "graphs/trees",
    "Two Pointers": "foundations/two-pointers",
}


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    extra = json.loads(Path(sys.argv[1]).read_text())["EXTRA_PROBLEMS"]
    dry = "--dry-run" in sys.argv
    for slug in set(TAG_TO_TOPIC.values()):
        # pattern pages live in topics/foundations/patterns/ but keep the slug foundations/<name>
        path = slug.replace("foundations/", "foundations/patterns/", 1)
        if not (TOPICS / f"{slug}.mdx").exists() and not (TOPICS / f"{path}.mdx").exists():
            print(f"unknown topic slug in TAG_TO_TOPIC: {slug}")
            return 1
    tags_by_cpid = {}
    for e in extra:
        if e["uniqueId"].startswith("usaco-"):
            tags_by_cpid[int(e["uniqueId"][6:])] = e.get("tags", [])
    # The file keeps one problem per line; edit those lines in place to keep its layout.
    lines = INDEX.read_text().split("\n")
    filled = still_empty = 0
    for k, line in enumerate(lines):
        m = re.match(r'\s*\{"cpid": (\d+),.*"topics": \[\]', line)
        if not m:
            continue
        topics = []
        for tag in tags_by_cpid.get(int(m.group(1)), []):
            slug = TAG_TO_TOPIC.get(tag)
            if slug and slug not in topics:
                topics.append(slug)
        if topics:
            lines[k] = line.replace('"topics": []', '"topics": ' + json.dumps(topics), 1)
            filled += 1
        else:
            still_empty += 1
    print(f"filled {filled} problems; {still_empty} still have no topic")
    if not dry:
        text = "\n".join(lines)
        json.loads(text)  # still valid JSON
        INDEX.write_text(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
