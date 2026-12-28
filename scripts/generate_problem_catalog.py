"""Validate the problem-catalog sources and generate the catalogs, index pages, and topic maps.

Inputs (all relative to the repo root):
- problem notes: web/src/content/docs/practice/ladders/<area>/<subtopic>/<note>.mdx
  (metadata is the `- Key: value` list before the first `## ` heading)
- data/topic-resources.json, data/problem-overrides.json, data/external-problem-pools.json
- solutions/<area>/<subtopic>/<name>.cpp (each one belongs to exactly one note in the same <area>/<subtopic>;
  helpers *.brute.cpp / *.gen.cpp / *.check.cpp / *.interactor.cpp and anything under a variants/ folder are not solutions)
- data/cses-tasks.json (optional): CSES task id -> name, used to check CSES links
- data/usaco-index.json (optional): USACO Guide modules, contest archive and Training Gateway (practice/usaco page);
- data/contests/*.json (optional): official contest archives (contests/ pages), built by scripts/contests/build_*.py;
  checked for topic slugs and ids, and curated USACO problems must carry the archive's name

Page references in the data files and in the generated catalog JSON are *site routes*: the page path
relative to web/src/content/docs without extension or slashes, e.g. `topics/graphs/flow`
(file web/src/content/docs/topics/graphs/flow.mdx, URL /topics/graphs/flow/).

Outputs:
- data/problem-catalog.json, data/external-problem-catalog.json, data/topic-catalog.json
  (read by the Problem Finder island, web/src/components/finder/; the topic catalog is the per-topic
  reference card that replaced the old generated Problem Index, External Problem Index and Topic Maps pages)
- data/repo-problem-catalog.csv, data/external-problem-catalog.csv
"""

from __future__ import annotations

import argparse
import csv
import json
import posixpath
import re
import subprocess
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

import sys as _sys

_sys.path.insert(0, str(Path(__file__).resolve().parent))
from tier_rule import tier as rating_tier  # noqa: E402


ROOT = Path(__file__).resolve().parents[1]
GITHUB_BLOB = "https://github.com/mtuann/competitive-programming-cpp/blob/main/"


def configure_repo_root(root: Path) -> None:
    global ROOT
    global CONTENT_DIR
    global NOTES_ROOT
    global DATA_DIR
    global PROBLEM_OVERRIDES
    global TOPIC_RESOURCES
    global EXTERNAL_PROBLEM_POOLS
    global PROBLEM_JSON
    global EXTERNAL_PROBLEM_JSON
    global OUTPUT_CSV
    global EXTERNAL_OUTPUT_CSV
    global TOPIC_CATALOG_JSON
    global GENERATED_OUTPUT_PATHS
    global SOLUTIONS_DIR
    global CSES_TASKS

    ROOT = root.resolve()
    CONTENT_DIR = ROOT / "web" / "src" / "content" / "docs"
    NOTES_ROOT = CONTENT_DIR / "practice" / "ladders"
    DATA_DIR = ROOT / "data"

    PROBLEM_OVERRIDES = DATA_DIR / "problem-overrides.json"
    TOPIC_RESOURCES = DATA_DIR / "topic-resources.json"
    EXTERNAL_PROBLEM_POOLS = DATA_DIR / "external-problem-pools.json"
    CSES_TASKS = DATA_DIR / "cses-tasks.json"
    SOLUTIONS_DIR = ROOT / "solutions"

    PROBLEM_JSON = DATA_DIR / "problem-catalog.json"
    EXTERNAL_PROBLEM_JSON = DATA_DIR / "external-problem-catalog.json"
    OUTPUT_CSV = DATA_DIR / "repo-problem-catalog.csv"
    EXTERNAL_OUTPUT_CSV = DATA_DIR / "external-problem-catalog.csv"
    TOPIC_CATALOG_JSON = DATA_DIR / "topic-catalog.json"
    GENERATED_OUTPUT_PATHS = [
        PROBLEM_JSON,
        EXTERNAL_PROBLEM_JSON,
        OUTPUT_CSV,
        EXTERNAL_OUTPUT_CSV,
        TOPIC_CATALOG_JSON,
    ]


configure_repo_root(ROOT)


AREA_ORDER = [
    "foundations",
    "data-structures",
    "graphs",
    "dp",
    "greedy",
    "math",
    "combinatorics",
    "strings",
    "geometry",
    "advanced",
]

AREA_LABELS = {
    "foundations": "Foundations",
    "data-structures": "Data Structures",
    "graphs": "Graphs",
    "dp": "DP",
    "greedy": "Greedy",
    "math": "Math",
    "combinatorics": "Combinatorics",
    "strings": "Strings",
    "geometry": "Geometry",
    "advanced": "Advanced",
}

BUCKET_ORDER = [
    "warm-up",
    "core",
    "practice",
    "variants",
    "classic",
    "stretch",
    "advanced",
    "challenge",
    "cross-topic",
    "theory",
    "ladder",
]

BUCKET_LABELS = {
    "warm-up": "Warm-Up",
    "core": "Core",
    "practice": "Practice",
    "variants": "Variants",
    "classic": "Classics",
    "stretch": "Stretch",
    "advanced": "Advanced",
    "challenge": "Challenge",
    "cross-topic": "Cross-Topic",
    "theory": "Theory / Course",
    "ladder": "Practice Ladder",
}

LADDER_TO_TUTORIAL_OVERRIDES = {
    "math/gcd-lcm": "topics/math/number-theory-basics",
    "math/fft": "topics/math/fft-ntt",
    "greedy/prefix-constraints": "",
}

METADATA_RE = re.compile(r"^- ([^:]+):\s*(.*)$")
MD_LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
HTTP_URL_RE = re.compile(r"^https?://", re.IGNORECASE)

SOURCE_KIND_TAXONOMY = {
    "paper": "Primary",
    "official docs": "Primary",
    "official curriculum": "Primary",
    "course": "Course",
    "course notes": "Course",
    "reference": "Reference",
    "trusted guide": "Reference",
    "textbook": "Reference",
    "trusted tutorial": "Essay / Blog",
    "problem": "Practice",
    "practice": "Practice",
    "problem set": "Practice",
    "problem bank": "Practice",
    "contest archive": "Practice",
    "benchmark suite": "Practice",
    "course exercises": "Practice",
    "problem writeup": "Reference",
}


SOURCE_ALIASES = {
    "csesproblemset": "CSES",
    "uvaonlinejudge": "UVa",
}

BUCKET_ALIASES = {
    "warmup": "warm-up",
    "warm-up": "warm-up",
    "warm up": "warm-up",
    "classics": "classic",
    "variant": "variants",
}

WORD_LABEL_OVERRIDES = {
    "#p": "#P",
    "1d": "1D",
    "2d": "2D",
    "apio": "APIO",
    "apsp": "APSP",
    "atcoder": "AtCoder",
    "bfs": "BFS",
    "cses": "CSES",
    "cf": "CF",
    "dag": "DAG",
    "dfs": "DFS",
    "dp": "DP",
    "dsu": "DSU",
    "fft": "FFT",
    "gcd": "GCD",
    "hld": "HLD",
    "icpc": "ICPC",
    "imo": "Imos",
    "imos": "Imos",
    "inf": "INF",
    "kmp": "KMP",
    "lca": "LCA",
    "lcm": "LCM",
    "lcp": "LCP",
    "lcs": "LCS",
    "lp": "LP",
    "mst": "MST",
    "ntt": "NTT",
    "pcp": "PCP",
    "pspace": "PSPACE",
    "ptas": "PTAS",
    "sat": "SAT",
    "scc": "SCC",
    "sssp": "SSSP",
    "stl": "STL",
    "tsp": "TSP",
    "usaco": "USACO",
    "uva": "UVa",
    "wf": "WF",
    "xor": "XOR",
    "mos": "Mo's",
}

TRACK_ALIASES = {
    "binarysearch": "binary search",
    "bipartitematching": "bipartite matching",
    "countingdp": "counting dp",
    "dagdp": "dag dp",
    "dictionarymatching": "dictionary matching",
    "distinctsubstrings": "distinct substrings",
    "dsuontree": "dsu on tree",
    "dynamicqueries": "dynamic queries",
    "gcdlcm": "gcd/lcm",
    "grids": "grid",
    "modarithmetic": "mod arithmetic",
    "griddp": "grid dp",
    "librarychecker": "library checker",
    "lineardp": "linear dp",
    "multisetpermutations": "multiset permutations",
    "numbertheory": "number theory",
    "pathreconstruction": "path reconstruction",
    "pathmaxquery": "path max query",
    "prefixsumdp": "prefix dp",
    "rankunrank": "permutation ranking",
    "rankunrankcounting": "ranking and counting",
    "rankingunranking": "permutation ranking",
    "rollinghash": "rolling hash",
    "segmenteddp": "segmented dp",
    "shortestpaths": "shortest paths",
    "statedp": "state dp",
    "subsetsum": "subset sum",
    "stringdp": "string dp",
    "substringcomparison": "substring comparison",
    "treedp": "tree dp",
}

STYLE_ALIASES = {
    "datastructures": "data-structure-heavy",
    "divideandconquer": "divide-and-conquer",
    "dynamicdatastructures": "dynamic data structures",
    "numbertheory": "number theory",
    "sweepline": "sweep-line",
    "twopointers": "two-pointers",
}

TAG_ALIASES = {
    "2dprefixsum": "2d prefix sums",
    "2dprefixsums": "2d prefix sums",
    "benchmark": "verification",
    "differencearray": "difference array",
    "dynamicprogramming": "dp",
    "failurelinks": "failure links",
    "factorialnumbersystem": "factoradic",
    "factoradics": "factoradic",
    "fenwicktree": "fenwick",
    "flows": "flow",
    "groupaction": "group actions",
    "mosalgorithm": "mos algorithm",
    "multiplepatterns": "multi-pattern matching",
    "multisetpermutations": "multiset permutations",
    "mod1e97": "mod arithmetic",
    "modulo": "mod arithmetic",
    "palindromes": "palindrome",
    "permutationranking": "permutation ranking",
    "permutation": "permutations",
    "permutationsofmultiset": "multiset permutations",
    "permutationswithduplicates": "duplicate permutations",
    "pathreconstruction": "path reconstruction",
    "rootedtrees": "rooted tree",
    "segmenttree": "segment tree",
    "substringhash": "substring comparison",
    "sweepline": "sweep line",
    "textscan": "text scanning",
    "trieorhash": "hash or trie",
    "valuemaximize": "value maximization",
    "valuemaximization": "value maximization",
}

PREREQUISITE_ALIASES = {
    "euclidsalgorithm": "euclid's algorithm",
    "failurelinks": "failure links",
    "gcdlcmbasics": "gcd/lcm basics",
    "hashmaps": "hash maps",
    "lexicographiccomparison": "lexicographic order",
    "lexicographicordering": "lexicographic order",
    "modarithmetic": "modular arithmetic",
    "moduloarithmetic": "modular arithmetic",
    "modulobasics": "modular arithmetic",
    "modularreduction": "modular arithmetic",
    "multisethandling": "multisets",
    "outputlinkpropagation": "output links",
    "pointupdates": "point updates",
    "prefixfunction": "prefix function",
    "rootedtrees": "rooted tree",
    "setmapdedup": "set or map deduplication",
    "subsetsums": "subset sum",
    "treerooting": "rooted tree",
}

GENERIC_CONTEXT_KEYS = {
    "course",
    "intro",
    "verification",
}

GENERIC_TAG_KEYS = {
    "benchmark",
    "constraints",
    "official",
    "practice",
    "reference",
    "verification",
}

TAG_REDUNDANCY_EXCEPTIONS_BY_SLUG = {
    "combinatorics/counting-basics": {"derangements"},
    "math/gcd-lcm": {"euclid", "gcd", "lcm"},
}

CONTEXT_SUPPRESSION_BY_SLUG = {
    "data-structures/heaps-and-ordered-sets": {"ordered set"},
    "foundations/reasoning": {"greedy"},
    "foundations/sorting": {"greedy"},
    "graphs/flow": {"flow", "max flow"},
    "graphs/gomory-hu": {"flow"},
    "graphs/hld": {"trees"},
    "graphs/lca": {"trees"},
    "graphs/min-cost-flow": {"flow"},
    "graphs/mst": {"trees"},
    "dp/tree-dp": {"trees"},
}

DIFFICULTY_LABELS = {
    "easy": "Easy",
    "easy-medium": "Easy-Medium",
    "medium": "Medium",
    "medium-hard": "Medium-Hard",
    "hard": "Hard",
    "very-hard": "Very Hard",
    "theory": "Theory",
}

DIFFICULTY_ORDER = [
    "easy",
    "easy-medium",
    "medium",
    "medium-hard",
    "hard",
    "very-hard",
    "theory",
]


# Allowed `- Judge / source:` values of a problem note. Contest names and ids go in `- Origin:` or the URL.
NOTE_JUDGES = {
    "AOJ",
    "AtCoder",
    "CSES",
    "Codeforces",
    "Codeforces Gym",
    "E-olymp",
    "HDU",
    "Kattis",
    "LeetCode",
    "Library Checker",
    "Luogu",
    "POJ",
    "Repo benchmark",
    "SPOJ",
    "Timus",
    "UOJ",
    "USACO",
    "UVa",
    "VN SPOJ",
    "VNOJ",
    "oj.uz",
}

NOTE_STATUSES = {"solved", "partial"}

SOLUTION_HELPER_SUFFIXES = (".brute.cpp", ".gen.cpp", ".check.cpp", ".interactor.cpp")

# Solutions that do not have a problem note yet. Each entry must exist and must not have a note;
# remove the entry when the note is written.
SOLUTIONS_WITHOUT_NOTES = {
}

CSES_TASK_RE = re.compile(r"^https?://cses\.fi/problemset/task/(\d+)/?$")


class ValidationError(RuntimeError):
    """Raised when catalog source data violates repository invariants."""


def is_http_url(value: object) -> bool:
    return bool(HTTP_URL_RE.match(clean_value(value)))


def canonical_problem_url(value: object) -> str:
    text = clean_value(value)
    if not text:
        return ""

    parts = urlsplit(text)
    scheme = parts.scheme.lower()
    netloc = parts.netloc.lower()
    path = re.sub(r"/+$", "", parts.path) or "/"
    return urlunsplit((scheme, netloc, path, parts.query, ""))


def clean_value(value: object) -> str:
    if value is None:
        return ""
    return str(value).strip().replace("`", "").strip()


def split_csvish(value: str) -> list[str]:
    if not value:
        return []
    return [part.strip() for part in value.split(",") if part.strip()]


def unique(items: list[str]) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for item in items:
        if item and item not in seen:
            seen.add(item)
            out.append(item)
    return out


def comparison_key(value: object) -> str:
    text = clean_value(value).lower()
    text = text.replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", "", text)


def normalize_phrase(value: object, aliases: dict[str, str] | None = None) -> str:
    text = clean_value(value)
    if not text or text.lower() == "none":
        return ""
    text = text.replace("_", " ")
    text = re.sub(r"\s+", " ", text).strip()
    if aliases:
        alias = aliases.get(comparison_key(text))
        if alias:
            return alias
    return text.lower()


def format_display_label(value: object) -> str:
    text = clean_value(value)
    if not text:
        return ""

    parts = re.split(r"([ /+-])", text)
    out: list[str] = []
    for part in parts:
        if not part:
            continue
        if re.fullmatch(r"[ /+-]", part):
            out.append(part)
            continue
        token = part.lower()
        out.append(WORD_LABEL_OVERRIDES.get(token, token.capitalize()))
    return re.sub(r"\s+", " ", "".join(out)).strip()


def normalize_descriptor_list(
    items: list[str], *, aliases: dict[str, str] | None = None, humanize: bool = False
) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for item in items:
        canonical = normalize_phrase(item, aliases)
        key = comparison_key(canonical)
        if not key or key in seen:
            continue
        seen.add(key)
        out.append(format_display_label(canonical) if humanize else canonical)
    return out


def descriptor_redundant_keys(slug: str, source: str = "", extra_labels: list[str] | None = None) -> set[str]:
    area, subtopic = slug.split("/", 1)
    words = [word for word in re.split(r"[-/ ]+", f"{area} {subtopic}") if word]
    keys = {
        comparison_key(area),
        comparison_key(subtopic),
        comparison_key(subtopic.replace("-", " ")),
        comparison_key(slug),
        comparison_key(slug.replace("/", " ")),
        comparison_key(source),
    }
    for word in words:
        keys.add(comparison_key(word))
        if word.endswith("s"):
            keys.add(comparison_key(word[:-1]))
        else:
            keys.add(comparison_key(word + "s"))

    for label in extra_labels or []:
        keys.add(comparison_key(label))

    return keys


def normalize_source(value: object) -> str:
    text = clean_value(value)
    if not text:
        return ""
    if re.fullmatch(r"Codeforces\s+\d+[A-Z]?", text):
        return "Codeforces"
    return SOURCE_ALIASES.get(comparison_key(text), text)


VI_STATEMENT_SOURCE_RE = re.compile(r"^(?:VNOJ|VN SPOJ|VNOI|VOI)\b")
VI_STATEMENT_HOSTS = ("oj.vnoi.info", "vn.spoj.com")


def vietnamese_statement(source: object, url: object) -> bool:
    """A problem from a Vietnamese judge or contest (VNOJ, VN SPOJ, VOI): its statement is in Vietnamese. The Problem
    Finder's "Vietnamese statement" filter reads this flag ("vi": true in the generated JSON; official contest tasks get
    it from their series in web/src/components/finder/finder.ts)."""
    host = urlsplit(clean_value(url)).netloc.lower().removeprefix("www.")
    return bool(VI_STATEMENT_SOURCE_RE.match(clean_value(source))) or host in VI_STATEMENT_HOSTS


def normalize_bucket(value: object) -> str:
    text = clean_value(value).lower()
    if not text or text == "none":
        return "core"

    text = text.replace("_", " ")
    text = re.sub(r"\s+", " ", text).strip()
    aliased = BUCKET_ALIASES.get(text)
    if aliased:
        return aliased

    slug = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return slug or "core"


def normalize_difficulty(value: object) -> str:
    text = clean_value(value).lower()
    if not text or text == "none":
        return ""

    rating_match = re.search(r"\b(\d{3,4})\b", text)
    if rating_match:
        # a bare rating is a Codeforces-style rating: the one rule in page-structure.json `tierRule`
        return (rating_tier("Codeforces", int(rating_match.group(1))) or "").lower()

    text = text.replace("_", " ")
    text = re.sub(r"\s+", " ", text).strip()
    aliases = {
        "very easy": "easy",
        "easy medium": "easy-medium",
        "normal": "medium",
        "medium hard": "medium-hard",
        "very hard": "very-hard",
        "advanced": "very-hard",
        "theory": "theory",
    }
    aliased = aliases.get(text, text)
    return aliased.replace(" ", "-")


def difficulty_sort_key(difficulty: str) -> tuple[int, str]:
    if difficulty in DIFFICULTY_ORDER:
        return DIFFICULTY_ORDER.index(difficulty), difficulty
    if not difficulty:
        return len(DIFFICULTY_ORDER), ""
    return len(DIFFICULTY_ORDER), difficulty


def difficulty_label(difficulty: str) -> str:
    if difficulty in DIFFICULTY_LABELS:
        return DIFFICULTY_LABELS[difficulty]
    if not difficulty:
        return "-"
    return format_display_label(difficulty.replace("-", " "))


def drop_contexts(contexts: list[str], keys_to_drop: set[str]) -> list[str]:
    return [context for context in contexts if comparison_key(context) not in keys_to_drop]


def upsert_context(contexts: list[str], label: str) -> list[str]:
    key = comparison_key(label)
    if any(comparison_key(context) == key for context in contexts):
        return contexts
    return contexts + [label]


def prune_contexts(slug: str, contexts: list[str]) -> list[str]:
    cleaned = list(contexts)
    context_keys = {comparison_key(context) for context in cleaned}

    cleaned = drop_contexts(
        cleaned,
        {comparison_key(value) for value in CONTEXT_SUPPRESSION_BY_SLUG.get(slug, set())},
    )
    context_keys = {comparison_key(context) for context in cleaned}

    if "dagdp" in context_keys:
        cleaned = drop_contexts(cleaned, {"dag"})
        context_keys = {comparison_key(context) for context in cleaned}

    if "dag" in context_keys and "dp" in context_keys:
        cleaned = drop_contexts(cleaned, {"dag", "dp"})
        cleaned = upsert_context(cleaned, "DAG DP")
        context_keys = {comparison_key(context) for context in cleaned}

    if "gridbfs" in context_keys or ("grid" in context_keys and "bfs" in context_keys):
        cleaned = drop_contexts(cleaned, {"grids", "grid", "bfs", "gridbfs"})
        cleaned = upsert_context(cleaned, "Grid BFS")
        context_keys = {comparison_key(context) for context in cleaned}

    if "griddfs" in context_keys or ("grid" in context_keys and "dfs" in context_keys):
        cleaned = drop_contexts(cleaned, {"grids", "grid", "dfs", "griddfs"})
        cleaned = upsert_context(cleaned, "Grid DFS")
        context_keys = {comparison_key(context) for context in cleaned}

    if "grid" in context_keys and "grids" in context_keys:
        cleaned = drop_contexts(cleaned, {"grids"})
        context_keys = {comparison_key(context) for context in cleaned}

    if "dp" in context_keys and len(cleaned) > 1:
        cleaned = drop_contexts(cleaned, {"dp"})
        context_keys = {comparison_key(context) for context in cleaned}

    if "counting" in context_keys and any(key != "counting" and "count" in key for key in context_keys):
        cleaned = drop_contexts(cleaned, {"counting"})

    return cleaned


def drop_descriptors(items: list[str], keys_to_drop: set[str]) -> list[str]:
    return [item for item in items if comparison_key(item) not in keys_to_drop]


def prune_tags(tags: list[str]) -> list[str]:
    cleaned = list(tags)
    tag_keys = {comparison_key(tag) for tag in cleaned}

    if "greedy" in tag_keys and len(cleaned) > 1:
        cleaned = drop_descriptors(cleaned, {"greedy"})
        tag_keys = {comparison_key(tag) for tag in cleaned}

    if "counting" in tag_keys and any(key != "counting" and "count" in key for key in tag_keys):
        cleaned = drop_descriptors(cleaned, {"counting"})
        tag_keys = {comparison_key(tag) for tag in cleaned}

    if "queries" in tag_keys and len(cleaned) > 1:
        cleaned = drop_descriptors(cleaned, {"queries"})
        tag_keys = {comparison_key(tag) for tag in cleaned}

    if "strings" in tag_keys and len(cleaned) > 1:
        cleaned = drop_descriptors(cleaned, {"strings"})
        tag_keys = {comparison_key(tag) for tag in cleaned}

    if "flow" in tag_keys and any(key != "flow" and "flow" in key for key in tag_keys):
        cleaned = drop_descriptors(cleaned, {"flow"})
        tag_keys = {comparison_key(tag) for tag in cleaned}

    if "modarithmetic" in tag_keys and "modulo" in tag_keys:
        cleaned = drop_descriptors(cleaned, {"modulo"})

    return cleaned


def normalize_tag_list(slug: str, source: str, contexts: list[str], tags: list[str]) -> list[str]:
    redundant_keys = descriptor_redundant_keys(slug, source, contexts)
    redundant_keys -= {comparison_key(tag) for tag in TAG_REDUNDANCY_EXCEPTIONS_BY_SLUG.get(slug, set())}
    out: list[str] = []
    seen: set[str] = set()
    for tag in tags:
        canonical = normalize_phrase(tag, TAG_ALIASES)
        key = comparison_key(canonical)
        if not key or key in seen or key in redundant_keys or key in GENERIC_TAG_KEYS:
            continue
        seen.add(key)
        out.append(format_display_label(canonical))
    return prune_tags(out)


def normalize_prerequisite_list(slug: str, contexts: list[str], prerequisites: list[str]) -> list[str]:
    redundant_keys = {comparison_key(context) for context in contexts}
    out: list[str] = []
    seen: set[str] = set()
    for prerequisite in prerequisites:
        canonical = normalize_phrase(prerequisite, PREREQUISITE_ALIASES)
        key = comparison_key(canonical)
        if not key or key in seen or key in redundant_keys:
            continue
        seen.add(key)
        out.append(format_display_label(canonical))
    return out


def normalize_track_list(slug: str, source: str, tracks: list[str]) -> list[str]:
    area, subtopic = slug.split("/", 1)
    subtopic_words = [word for word in re.split(r"[-/ ]+", subtopic) if word]
    redundant_keys = {
        comparison_key(area),
        comparison_key(subtopic),
        comparison_key(subtopic.replace("-", " ")),
        comparison_key(slug),
        comparison_key(slug.replace("/", " ")),
        comparison_key(source),
    }
    for word in subtopic_words:
        redundant_keys.add(comparison_key(word))
        if word.endswith("s"):
            redundant_keys.add(comparison_key(word[:-1]))
        else:
            redundant_keys.add(comparison_key(word + "s"))

    out: list[str] = []
    seen: set[str] = set()
    for track in tracks:
        canonical = normalize_phrase(track, TRACK_ALIASES)
        key = comparison_key(canonical)
        if not key or key in seen or key in redundant_keys or key in GENERIC_CONTEXT_KEYS:
            continue
        seen.add(key)
        out.append(format_display_label(canonical))
    return prune_contexts(slug, out)


def load_json(path: Path) -> dict:
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


FRONTMATTER_RE = re.compile(r"\A---\n.*?\n---[ \t]*\n", re.S)
INLINE_CODE_RE = re.compile(r"(`+)(?:.+?)\1")


def unescape_mdx(text: str) -> str:
    r"""Undo the MDX escaping applied outside inline code (`\{`, `\}`, `&lt;`, `{/* comments */}`)."""
    out: list[str] = []
    pos = 0
    for match in INLINE_CODE_RE.finditer(text):
        out.append(_unescape_mdx_plain(text[pos : match.start()]))
        out.append(match.group(0))
        pos = match.end()
    out.append(_unescape_mdx_plain(text[pos:]))
    return "".join(out)


def _unescape_mdx_plain(text: str) -> str:
    text = re.sub(r"\{/\*.*?\*/\}", "", text)
    return text.replace("\\{", "{").replace("\\}", "}").replace("&lt;", "<")


def parse_metadata(note_path: Path) -> dict[str, str]:
    """Read the `- Key: value` metadata list of a problem note (MDX), stopping at the first `## ` heading."""
    text = note_path.read_text(encoding="utf-8")
    text = FRONTMATTER_RE.sub("", text, count=1)
    meta: dict[str, str] = {}
    for line in text.splitlines():
        if line.startswith("## "):
            break
        match = METADATA_RE.match(line)
        if not match:
            continue
        key = match.group(1).strip()
        value = clean_value(unescape_mdx(match.group(2)))
        meta[key] = value
    return meta


def extract_url(value: str) -> str:
    match = MD_LINK_RE.search(value)
    if match:
        return match.group(2)
    return value


def route_of_content_file(path: Path) -> str:
    """web/src/content/docs/x/y.mdx -> site route `x/y`."""
    return path.relative_to(CONTENT_DIR).with_suffix("").as_posix()


def content_file_of_route(route: str) -> Path:
    return CONTENT_DIR / f"{route}.mdx"


def route_exists(route: str) -> bool:
    return content_file_of_route(route).is_file()


def relative_route(from_route: str, to_route: str) -> str:
    """Relative link between two routes; site URLs end in `/`, so routes behave like directories."""
    rel = posixpath.relpath(to_route or ".", from_route or ".")
    return "./" if rel == "." else rel + "/"


def repo_rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def primary_slug_from_note(note_route: str) -> str:
    parts = note_route.split("/")
    return f"{parts[2]}/{parts[3]}"


def ladder_route_of_note(note_route: str) -> str:
    return note_route.rsplit("/", 1)[0]


def default_tutorial_path(slug: str) -> str:
    if slug in LADDER_TO_TUTORIAL_OVERRIDES:
        return LADDER_TO_TUTORIAL_OVERRIDES[slug]

    area, subtopic = slug.split("/", 1)
    candidate = f"topics/{area}/{subtopic}"
    if route_exists(candidate):
        return candidate
    return ""


def note_title_fields(title_value: str, note_path: Path) -> tuple[str, str]:
    title_value = clean_value(title_value)
    if " - " in title_value:
        _, title = title_value.split(" - ", 1)
        return note_path.stem.upper(), title.strip()
    return note_path.stem.upper(), title_value


def display_label_for_slug(slug: str, topic_resources: dict[str, dict]) -> str:
    if slug in topic_resources and topic_resources[slug].get("title"):
        return topic_resources[slug]["title"]
    area, sub = slug.split("/", 1)
    return f"{AREA_LABELS.get(area, area.title())} -> {sub.replace('-', ' ').title()}"


def iter_problem_note_paths() -> list[Path]:
    """Every MDX page under practice/ladders except the area and ladder index pages
    (practice/ladders/<area>.mdx and practice/ladders/<area>/<subtopic>.mdx)."""
    if not NOTES_ROOT.exists():
        return []
    return sorted(path for path in NOTES_ROOT.rglob("*.mdx") if len(path.relative_to(NOTES_ROOT).parts) > 2)


def append_issue(issues: list[str], message: str) -> None:
    issues.append(message)


def raise_for_issues(issues: list[str]) -> None:
    if not issues:
        return

    message_lines = ["Catalog input validation failed:"]
    for issue in issues:
        message_lines.append(f"- {issue}")
    raise ValidationError("\n".join(message_lines))


def validate_slug_reference(label: str, slug: object, topic_resources: dict[str, dict], issues: list[str]) -> None:
    text = clean_value(slug)
    if not text:
        append_issue(issues, f"{label} must be a non-empty topic slug.")
        return

    parts = text.split("/", 1)
    if len(parts) != 2 or not parts[0] or not parts[1]:
        append_issue(issues, f"{label} must have the form '<area>/<subtopic>', got {text!r}.")
        return

    area = parts[0]
    if area not in AREA_ORDER:
        append_issue(issues, f"{label} uses unknown area {area!r}.")
    if text not in topic_resources:
        append_issue(issues, f"{label} references unknown topic slug {text!r}.")


ROUTE_RE = re.compile(r"^[a-z0-9][a-z0-9._-]*(?:/[a-z0-9][a-z0-9._-]*)*$")


def validate_route_shape(label: str, route: str, issues: list[str]) -> bool:
    if not ROUTE_RE.match(route) or route.endswith((".md", ".mdx")):
        append_issue(
            issues,
            f"{label} must be a site route like 'topics/graphs/flow' (no leading/trailing slash or file extension), got {route!r}.",
        )
        return False
    return True


def validate_page_route(
    label: str,
    route: object,
    *,
    expected_prefix: str,
    issues: list[str],
    allow_blank: bool = False,
) -> None:
    text = clean_value(route)
    if not text:
        if not allow_blank:
            append_issue(issues, f"{label} must not be blank.")
        return

    if not validate_route_shape(label, text, issues):
        return
    if not text.startswith(expected_prefix):
        append_issue(issues, f"{label} must start with {expected_prefix!r}, got {text!r}.")
    if not route_exists(text):
        append_issue(issues, f"{label} points to missing page {text!r} (expected {repo_rel(content_file_of_route(text))}).")


def validate_string_list(
    label: str,
    value: object,
    issues: list[str],
    *,
    aliases: dict[str, str] | None = None,
    allow_empty: bool = True,
) -> list[str]:
    if not isinstance(value, list):
        append_issue(issues, f"{label} must be a list of strings.")
        return []

    cleaned_values: list[str] = []
    seen_keys: dict[str, str] = {}
    normalized_keys: dict[str, str] = {}
    for idx, item in enumerate(value):
        text = clean_value(item)
        item_label = f"{label}[{idx}]"
        if not text:
            append_issue(issues, f"{item_label} must be a non-empty string.")
            continue

        key = comparison_key(text)
        if key in seen_keys:
            append_issue(issues, f"{label} contains duplicate values {seen_keys[key]!r} and {text!r}.")
        else:
            seen_keys[key] = text

        canonical = normalize_phrase(text, aliases)
        canonical_key = comparison_key(canonical)
        previous = normalized_keys.get(canonical_key)
        if previous and previous != text:
            append_issue(
                issues,
                f"{label} contains alias-colliding values {previous!r} and {text!r}; keep only one canonical spelling.",
            )
        else:
            normalized_keys[canonical_key] = text

        cleaned_values.append(text)

    if not cleaned_values and not allow_empty:
        append_issue(issues, f"{label} must contain at least one item.")
    return cleaned_values


def validate_source_items(label: str, items: object, issues: list[str], *, allow_empty: bool = False) -> None:
    if not isinstance(items, list):
        append_issue(issues, f"{label} must be a list of source objects.")
        return

    if not items and not allow_empty:
        append_issue(issues, f"{label} must contain at least one source.")
        return

    seen_urls: dict[str, str] = {}
    for idx, item in enumerate(items):
        item_label = f"{label}[{idx}]"
        if not isinstance(item, dict):
            append_issue(issues, f"{item_label} must be an object with label/url/kind.")
            continue

        allowed_keys = {"kind", "label", "url"}
        extra_keys = sorted(set(item) - allowed_keys)
        missing_keys = sorted(allowed_keys - set(item))
        if missing_keys:
            append_issue(issues, f"{item_label} is missing expected keys: {', '.join(missing_keys)}.")
        if extra_keys:
            append_issue(issues, f"{item_label} has unknown keys: {', '.join(extra_keys)}.")

        source_label = clean_value(item.get("label", ""))
        source_url = clean_value(item.get("url", ""))
        source_kind = clean_value(item.get("kind", ""))

        if not source_label:
            append_issue(issues, f"{item_label}.label must be non-empty.")
        if not source_kind:
            append_issue(issues, f"{item_label}.kind must be non-empty.")
        elif source_kind not in SOURCE_KIND_TAXONOMY:
            allowed = ", ".join(sorted(SOURCE_KIND_TAXONOMY))
            append_issue(issues, f"{item_label}.kind {source_kind!r} is unknown. Allowed kinds: {allowed}.")
        if not source_url:
            append_issue(issues, f"{item_label}.url must be non-empty.")
            continue
        if not is_http_url(source_url):
            append_issue(issues, f"{item_label}.url must be http(s), got {source_url!r}.")
            continue

        canonical = canonical_problem_url(source_url)
        previous = seen_urls.get(canonical)
        if previous and previous != source_url:
            append_issue(
                issues,
                f"{label} contains duplicate source URLs {previous!r} and {source_url!r} after canonicalization.",
            )
        else:
            seen_urls[canonical] = source_url


def canonical_source_kind(kind: str) -> str:
    return SOURCE_KIND_TAXONOMY.get(kind, kind)


def normalized_source_kind(source: dict[str, object]) -> str:
    kind = str(source.get("kind", ""))
    if kind != "course exercises":
        return canonical_source_kind(kind)

    label = str(source.get("label", "")).lower()
    url = str(source.get("url", "")).lower()
    practice_markers = (
        "problem",
        "pset",
        "exercise",
        "assignment",
        "exam",
        "homework",
        "worksheet",
        "quiz",
    )
    practice_url_markers = tuple(f"/{marker}" for marker in practice_markers)
    course_markers = (
        "lecture note",
        "course",
        "syllabus",
        "schedule",
        "homepage",
    )

    if any(marker in url for marker in practice_markers) or any(marker in url for marker in practice_url_markers):
        return "Practice"
    if "textbook" in label:
        return "Reference"
    if any(marker in label or marker in url for marker in course_markers):
        return "Course"
    return "Course"


def split_follow_up_sources(sources: list[dict[str, object]]) -> tuple[list[dict[str, object]], list[dict[str, object]]]:
    practice_like: list[dict[str, object]] = []
    follow_up: list[dict[str, object]] = []
    for source in sources:
        if normalized_source_kind(source) == "Practice":
            practice_like.append(source)
        else:
            follow_up.append(source)
    return practice_like, follow_up


def filter_duplicate_source_urls(
    sources: list[dict[str, object]],
    *,
    urls_to_skip: set[str],
) -> list[dict[str, object]]:
    filtered: list[dict[str, object]] = []
    seen: set[str] = set()
    for source in sources:
        canonical = canonical_problem_url(source.get("url", ""))
        if canonical in urls_to_skip or canonical in seen:
            continue
        seen.add(canonical)
        filtered.append(source)
    return filtered


def validate_repo_companion_items(label: str, items: object, issues: list[str]) -> None:
    if not isinstance(items, list):
        append_issue(issues, f"{label} must be a list of repo companion objects.")
        return

    seen_paths: set[str] = set()
    allowed_prefixes = ("topics/", "practice/", "notebook/")
    for idx, item in enumerate(items):
        item_label = f"{label}[{idx}]"
        if not isinstance(item, dict):
            append_issue(issues, f"{item_label} must be an object with label/path/kind.")
            continue

        allowed_keys = {"kind", "label", "path"}
        extra_keys = sorted(set(item) - allowed_keys)
        missing_keys = sorted(allowed_keys - set(item))
        if missing_keys:
            append_issue(issues, f"{item_label} is missing expected keys: {', '.join(missing_keys)}.")
        if extra_keys:
            append_issue(issues, f"{item_label} has unknown keys: {', '.join(extra_keys)}.")

        companion_label = clean_value(item.get("label", ""))
        companion_path = clean_value(item.get("path", ""))
        companion_kind = clean_value(item.get("kind", ""))

        if not companion_label:
            append_issue(issues, f"{item_label}.label must be non-empty.")
        if not companion_kind:
            append_issue(issues, f"{item_label}.kind must be non-empty.")
        if not companion_path:
            append_issue(issues, f"{item_label}.path must be non-empty.")
            continue
        if companion_path in seen_paths:
            append_issue(issues, f"{label} repeats companion path {companion_path!r}.")
        else:
            seen_paths.add(companion_path)
        if not validate_route_shape(f"{item_label}.path", companion_path, issues):
            continue
        if companion_path != "template-library" and not companion_path.startswith(allowed_prefixes):
            append_issue(
                issues,
                f"{item_label}.path must be 'template-library' or start with one of {allowed_prefixes!r}, got {companion_path!r}.",
            )
        if not route_exists(companion_path):
            append_issue(
                issues,
                f"{item_label}.path points to missing page {companion_path!r} (expected {repo_rel(content_file_of_route(companion_path))}).",
            )


def collect_note_records(topic_resources: dict[str, dict], issues: list[str]) -> list[dict[str, str]]:
    required_fields = [
        "Title",
        "Judge / source",
        "Original URL",
        "Difficulty",
        "Status",
    ]
    deprecated_fields = [
        "Main topic",
    ]

    records: list[dict[str, str]] = []
    seen_codes: dict[str, str] = {}
    for note_path in iter_problem_note_paths():
        path_label = repo_rel(note_path)
        note_route = route_of_content_file(note_path)
        parts = note_route.split("/")
        if len(parts) != 5 or parts[0] != "practice" or parts[1] != "ladders":
            append_issue(
                issues,
                f"Problem note {path_label!r} must live at "
                "web/src/content/docs/practice/ladders/<area>/<subtopic>/<file>.mdx.",
            )
            continue

        meta = parse_metadata(note_path)
        for field in required_fields:
            if not clean_value(meta.get(field, "")):
                append_issue(issues, f"{path_label!r} is missing required metadata field {field!r}.")
        for field in deprecated_fields:
            if clean_value(meta.get(field, "")):
                append_issue(
                    issues,
                    f"{path_label!r} uses deprecated metadata field {field!r}; derive the canonical topic label from the ladder path instead.",
                )

        primary_slug = primary_slug_from_note(note_route)
        validate_slug_reference(f"{path_label} primary slug", primary_slug, topic_resources, issues)

        validate_page_route(
            f"{path_label} ladder page",
            ladder_route_of_note(note_route),
            expected_prefix="practice/ladders/",
            issues=issues,
        )

        title_value = meta.get("Title", note_path.stem.upper())
        code, _ = note_title_fields(title_value, note_path)
        if not code:
            append_issue(issues, f"{path_label!r} could not derive a problem code from metadata.")
        elif code in seen_codes:
            append_issue(issues, f"Problem code {code!r} is duplicated in {seen_codes[code]!r} and {path_label!r}.")
        else:
            seen_codes[code] = path_label

        original_url = extract_url(meta.get("Original URL", ""))
        if original_url and not is_http_url(original_url):
            append_issue(issues, f"{path_label!r} has non-http Original URL {original_url!r}.")
        mirror_url = extract_url(meta.get("Mirror URL", ""))
        if mirror_url and not is_http_url(mirror_url):
            append_issue(issues, f"{path_label!r} has non-http Mirror URL {mirror_url!r}.")
        solution_url = extract_url(meta.get("Solution file", ""))
        if solution_url and not is_http_url(solution_url):
            append_issue(issues, f"{path_label!r} has non-http Solution file URL {solution_url!r}.")

        secondary_topics = split_csvish(meta.get("Secondary topics", ""))
        secondary_keys: dict[str, str] = {}
        for topic in secondary_topics:
            key = comparison_key(topic)
            previous = secondary_keys.get(key)
            if previous and previous != topic:
                append_issue(
                    issues,
                    f"{path_label!r} repeats secondary topic labels {previous!r} and {topic!r}.",
                )
            else:
                secondary_keys[key] = topic

        records.append(
            {
                "code": code,
                "note_path": note_route,
                "primary_slug": primary_slug,
            }
        )

    return records


def validate_topic_resources(topic_resources: dict[str, dict], issues: list[str]) -> None:
    if not isinstance(topic_resources, dict) or not topic_resources:
        append_issue(issues, "topic-resources.json must be a non-empty object keyed by slug.")
        return

    seen_titles: dict[str, str] = {}
    for slug, entry in topic_resources.items():
        validate_slug_reference("topic-resources slug", slug, topic_resources, issues)
        if not isinstance(entry, dict):
            append_issue(issues, f"topic-resources[{slug!r}] must be an object.")
            continue

        required_keys = {
            "ladder_path",
            "learning_sources",
            "microtopics",
            "practice_sources",
            "summary",
            "title",
            "topic_path",
        }
        optional_keys = {"repo_companions"}
        extra_keys = sorted(set(entry) - required_keys - optional_keys)
        missing_keys = sorted(required_keys - set(entry))
        if missing_keys:
            append_issue(issues, f"topic-resources[{slug!r}] is missing expected keys: {', '.join(missing_keys)}.")
        if extra_keys:
            append_issue(issues, f"topic-resources[{slug!r}] has unknown keys: {', '.join(extra_keys)}.")

        title = clean_value(entry.get("title", ""))
        if not title:
            append_issue(issues, f"topic-resources[{slug!r}].title must be non-empty.")
        else:
            title_key = comparison_key(title)
            previous = seen_titles.get(title_key)
            if previous and previous != slug:
                append_issue(issues, f"topic-resources titles for {previous!r} and {slug!r} collide at {title!r}.")
            else:
                seen_titles[title_key] = slug

        if not clean_value(entry.get("summary", "")):
            append_issue(issues, f"topic-resources[{slug!r}].summary must be non-empty.")

        validate_page_route(
            f"topic-resources[{slug!r}].ladder_path",
            entry.get("ladder_path", ""),
            expected_prefix="practice/ladders/",
            issues=issues,
        )
        validate_page_route(
            f"topic-resources[{slug!r}].topic_path",
            entry.get("topic_path", ""),
            expected_prefix="topics/",
            issues=issues,
            allow_blank=True,
        )

        validate_string_list(
            f"topic-resources[{slug!r}].microtopics",
            entry.get("microtopics", []),
            issues,
            allow_empty=False,
        )
        validate_source_items(
            f"topic-resources[{slug!r}].learning_sources",
            entry.get("learning_sources", []),
            issues,
        )
        validate_source_items(
            f"topic-resources[{slug!r}].practice_sources",
            entry.get("practice_sources", []),
            issues,
        )
        validate_repo_companion_items(
            f"topic-resources[{slug!r}].repo_companions",
            entry.get("repo_companions", []),
            issues,
        )


def validate_problem_overrides(
    problem_overrides: dict[str, dict],
    note_records: list[dict[str, str]],
    topic_resources: dict[str, dict],
    issues: list[str],
) -> None:
    if not isinstance(problem_overrides, dict):
        append_issue(issues, "problem-overrides.json must be a top-level object keyed by problem code.")
        return

    note_by_code = {record["code"]: record for record in note_records if record.get("code")}
    allowed_keys = {"topic_tags", "patterns", "tracks"}
    for code, entry in problem_overrides.items():
        if code not in note_by_code:
            append_issue(issues, f"problem-overrides[{code!r}] does not match any repo note code.")
        if not isinstance(entry, dict):
            append_issue(issues, f"problem-overrides[{code!r}] must be an object.")
            continue

        extra_keys = sorted(set(entry) - allowed_keys)
        missing_keys = sorted(allowed_keys - set(entry))
        if missing_keys:
            append_issue(
                issues,
                f"problem-overrides[{code!r}] is missing expected keys: {', '.join(missing_keys)}.",
            )
        if extra_keys:
            append_issue(
                issues,
                f"problem-overrides[{code!r}] has unknown keys: {', '.join(extra_keys)}.",
            )

        topic_tags = validate_string_list(
            f"problem-overrides[{code!r}].topic_tags",
            entry.get("topic_tags", []),
            issues,
        )
        patterns = validate_string_list(
            f"problem-overrides[{code!r}].patterns",
            entry.get("patterns", []),
            issues,
        )
        tracks = validate_string_list(
            f"problem-overrides[{code!r}].tracks",
            entry.get("tracks", []),
            issues,
        )

        del patterns, tracks  # kept for validation side effects only

        primary_slug = note_by_code.get(code, {}).get("primary_slug", "")
        for slug in topic_tags:
            validate_slug_reference(f"problem-overrides[{code!r}].topic_tags", slug, topic_resources, issues)
            if slug == primary_slug:
                append_issue(
                    issues,
                    f"problem-overrides[{code!r}].topic_tags redundantly repeats primary slug {slug!r}.",
                )


def validate_external_problem_pools(
    external_problem_pools: dict[str, list[dict]],
    topic_resources: dict[str, dict],
    issues: list[str],
) -> None:
    if not isinstance(external_problem_pools, dict):
        append_issue(issues, "external-problem-pools.json must be a top-level object keyed by topic slug.")
        return

    missing_slugs = sorted(set(topic_resources) - set(external_problem_pools))
    extra_slugs = sorted(set(external_problem_pools) - set(topic_resources))
    if missing_slugs:
        append_issue(
            issues,
            f"external-problem-pools.json is missing topic keys for: {', '.join(missing_slugs[:10])}"
            + ("..." if len(missing_slugs) > 10 else ""),
        )
    if extra_slugs:
        append_issue(
            issues,
            f"external-problem-pools.json has unknown topic keys: {', '.join(extra_slugs[:10])}"
            + ("..." if len(extra_slugs) > 10 else ""),
        )

    for slug, rows in external_problem_pools.items():
        validate_slug_reference("external-problem-pools slug", slug, topic_resources, issues)
        if not isinstance(rows, list):
            append_issue(issues, f"external-problem-pools[{slug!r}] must be a list of problem objects.")
            continue

        required_keys = {
            "bucket",
            "difficulty",
            "prerequisites",
            "source",
            "styles",
            "tags",
            "title",
            "tracks",
            "url",
            "why_fit",
        }
        seen_urls: dict[str, str] = {}
        for idx, row in enumerate(rows):
            row_label = f"external-problem-pools[{slug!r}][{idx}]"
            if not isinstance(row, dict):
                append_issue(issues, f"{row_label} must be an object.")
                continue

            extra_keys = sorted(set(row) - required_keys)
            missing_keys = sorted(required_keys - set(row))
            if missing_keys:
                append_issue(issues, f"{row_label} is missing expected keys: {', '.join(missing_keys)}.")
            if extra_keys:
                append_issue(issues, f"{row_label} has unknown keys: {', '.join(extra_keys)}.")

            title = clean_value(row.get("title", ""))
            source = clean_value(row.get("source", ""))
            difficulty = clean_value(row.get("difficulty", ""))
            url = clean_value(row.get("url", ""))
            why_fit = clean_value(row.get("why_fit", ""))
            bucket = clean_value(row.get("bucket", ""))

            if not title:
                append_issue(issues, f"{row_label}.title must be non-empty.")
            if not source:
                append_issue(issues, f"{row_label}.source must be non-empty.")
            if not difficulty:
                append_issue(issues, f"{row_label}.difficulty must be non-empty.")
            if not why_fit:
                append_issue(issues, f"{row_label}.why_fit must be non-empty.")
            if not bucket:
                append_issue(issues, f"{row_label}.bucket must be non-empty.")

            if not url:
                append_issue(issues, f"{row_label}.url must be non-empty.")
            elif not is_http_url(url):
                append_issue(issues, f"{row_label}.url must be http(s), got {url!r}.")
            else:
                canonical_url = canonical_problem_url(url)
                previous = seen_urls.get(canonical_url)
                if previous and previous != url:
                    append_issue(
                        issues,
                        f"{row_label}.url duplicates another URL in {slug!r}: {previous!r} vs {url!r}.",
                    )
                else:
                    seen_urls[canonical_url] = url

            if source and not normalize_source(source):
                append_issue(issues, f"{row_label}.source {source!r} normalizes to an empty value.")
            if difficulty and difficulty not in DIFFICULTY_ORDER:
                append_issue(
                    issues,
                    f"{row_label}.difficulty {difficulty!r} is not one of: {', '.join(DIFFICULTY_ORDER)}"
                    f" (normalize_difficulty gives {normalize_difficulty(difficulty)!r}).",
                )

            validate_string_list(f"{row_label}.tracks", row.get("tracks", []), issues, aliases=TRACK_ALIASES)
            validate_string_list(f"{row_label}.tags", row.get("tags", []), issues, aliases=TAG_ALIASES)
            validate_string_list(f"{row_label}.styles", row.get("styles", []), issues, aliases=STYLE_ALIASES)
            validate_string_list(
                f"{row_label}.prerequisites",
                row.get("prerequisites", []),
                issues,
                aliases=PREREQUISITE_ALIASES,
            )


def iter_solution_paths() -> list[Path]:
    """Every solution source: solutions/**/*.cpp minus test helpers and variants/ folders."""
    if not SOLUTIONS_DIR.exists():
        return []
    return sorted(
        path
        for path in SOLUTIONS_DIR.rglob("*.cpp")
        if not path.name.endswith(SOLUTION_HELPER_SUFFIXES) and "variants" not in path.relative_to(SOLUTIONS_DIR).parts
    )


def solution_relpath_from_url(url: str) -> str:
    """`https://github.com/<repo>/blob/main/solutions/a/b/x.cpp` -> `solutions/a/b/x.cpp` ('' if not a repo solution link)."""
    if not url.startswith(GITHUB_BLOB):
        return ""
    rel = url[len(GITHUB_BLOB):]
    return rel if rel.startswith("solutions/") and rel.endswith(".cpp") else ""


def load_cses_tasks() -> dict[str, str]:
    if not CSES_TASKS.exists():
        return {}
    data = load_json(CSES_TASKS)
    return {str(task_id): clean_value(entry.get("name", "")) for task_id, entry in data.get("tasks", {}).items()}


def check_cses_name(label: str, url: str, name: str, cses_tasks: dict[str, str], issues: list[str], *, contains: bool = False) -> None:
    """If `url` is a CSES task link, its task id must exist and `name` must be (or contain) the task's name."""
    if not cses_tasks:
        return
    match = CSES_TASK_RE.match(clean_value(url))
    if not match:
        return
    task_id = match.group(1)
    expected = cses_tasks.get(task_id)
    if expected is None:
        append_issue(issues, f"{label}: CSES task {task_id} is not in data/cses-tasks.json.")
        return
    got, want = comparison_key(name), comparison_key(expected)
    if (want not in got) if contains else (got != want):
        append_issue(issues, f"{label}: CSES task {task_id} is {expected!r}, but the name is {name!r}.")


def validate_problem_set(
    topic_resources: dict[str, dict],
    external_problem_pools: dict[str, list[dict]],
    issues: list[str],
) -> None:
    """Cross-checks between notes, solution files and external links.

    - every note's Solution file is a repo link to an existing solution in the note's own <area>/<subtopic>
    - every solution has exactly one note (or is listed in SOLUTIONS_WITHOUT_NOTES)
    - Difficulty, Judge / source and Status come from fixed sets
    - no two notes share an Original URL
    - CSES ids match their names (when data/cses-tasks.json exists)
    """
    cses_tasks = load_cses_tasks()
    solution_owner: dict[str, str] = {}
    note_by_url: dict[str, str] = {}

    for note_path in iter_problem_note_paths():
        label = repo_rel(note_path)
        meta = parse_metadata(note_path)
        note_route = route_of_content_file(note_path)
        if len(note_route.split("/")) != 5:
            continue  # reported by collect_note_records
        slug = primary_slug_from_note(note_route)

        difficulty = clean_value(meta.get("Difficulty", ""))
        if difficulty and difficulty not in DIFFICULTY_ORDER:
            append_issue(issues, f"{label!r} Difficulty {difficulty!r} is not one of: {', '.join(DIFFICULTY_ORDER)}.")
        judge = clean_value(meta.get("Judge / source", ""))
        if judge and judge not in NOTE_JUDGES:
            append_issue(issues, f"{label!r} Judge / source {judge!r} is not one of: {', '.join(sorted(NOTE_JUDGES))}.")
        status = clean_value(meta.get("Status", ""))
        if status and status not in NOTE_STATUSES:
            append_issue(issues, f"{label!r} Status {status!r} is not one of: {', '.join(sorted(NOTE_STATUSES))}.")

        original_url = extract_url(meta.get("Original URL", ""))
        if is_http_url(original_url):
            key = canonical_problem_url(original_url)
            if key in note_by_url:
                append_issue(issues, f"{label!r} and {note_by_url[key]!r} have the same Original URL {original_url!r}.")
            else:
                note_by_url[key] = label
            _, short_title = note_title_fields(meta.get("Title", ""), note_path)
            check_cses_name(f"{label!r} Title", original_url, short_title, cses_tasks, issues)

        solution_url = extract_url(meta.get("Solution file", ""))
        if not solution_url:
            append_issue(issues, f"{label!r} has no Solution file.")
            continue
        solution = solution_relpath_from_url(solution_url)
        if not solution:
            append_issue(issues, f"{label!r} Solution file {solution_url!r} must be {GITHUB_BLOB}solutions/<area>/<subtopic>/<name>.cpp.")
            continue
        if not (ROOT / solution).is_file():
            append_issue(issues, f"{label!r} Solution file {solution!r} does not exist.")
        if posixpath.dirname(solution) != f"solutions/{slug}":
            append_issue(issues, f"{label!r} Solution file {solution!r} is not in solutions/{slug}/ (the note's topic folder).")
        if solution in solution_owner:
            append_issue(issues, f"{solution!r} is the Solution file of both {solution_owner[solution]!r} and {label!r}.")
        else:
            solution_owner[solution] = label

    for path in iter_solution_paths():
        rel = repo_rel(path)
        if rel not in solution_owner and rel not in SOLUTIONS_WITHOUT_NOTES:
            append_issue(issues, f"{rel!r} has no problem note (a note's `- Solution file:` must link to it).")
    for rel in sorted(SOLUTIONS_WITHOUT_NOTES):
        if rel in solution_owner:
            append_issue(issues, f"{rel!r} now has a note ({solution_owner[rel]!r}); remove it from SOLUTIONS_WITHOUT_NOTES.")
        elif not (ROOT / rel).is_file():
            append_issue(issues, f"{rel!r} is listed in SOLUTIONS_WITHOUT_NOTES but does not exist.")

    for slug, rows in external_problem_pools.items() if isinstance(external_problem_pools, dict) else []:
        for idx, row in enumerate(rows if isinstance(rows, list) else []):
            if isinstance(row, dict):
                check_cses_name(
                    f"external-problem-pools[{slug!r}][{idx}].title",
                    row.get("url", ""),
                    clean_value(row.get("title", "")),
                    cses_tasks,
                    issues,
                )
    for slug, entry in topic_resources.items() if isinstance(topic_resources, dict) else []:
        for field in ("learning_sources", "practice_sources"):
            for idx, source in enumerate(entry.get(field, []) if isinstance(entry, dict) else []):
                if isinstance(source, dict):
                    check_cses_name(
                        f"topic-resources[{slug!r}].{field}[{idx}].label",
                        source.get("url", ""),
                        clean_value(source.get("label", "")),
                        cses_tasks,
                        issues,
                        contains=True,
                    )


def validate_generated_problem_rows(rows: list[dict], topic_resources: dict[str, dict], issues: list[str]) -> None:
    seen_codes: dict[str, str] = {}
    for row in rows:
        code = clean_value(row.get("code", ""))
        note_path = clean_value(row.get("note_path", ""))
        if not code:
            append_issue(issues, f"Generated repo row for {note_path!r} is missing a code.")
            continue

        previous = seen_codes.get(code)
        if previous and previous != note_path:
            append_issue(issues, f"Generated repo rows duplicate code {code!r} in {previous!r} and {note_path!r}.")
        else:
            seen_codes[code] = note_path

        validate_slug_reference(f"Generated repo row {code!r} primary_slug", row.get("primary_slug", ""), topic_resources, issues)
        for idx, slug in enumerate(row.get("topic_tags", [])):
            validate_slug_reference(f"Generated repo row {code!r} topic_tags[{idx}]", slug, topic_resources, issues)

        validate_page_route(
            f"Generated repo row {code!r} note_path",
            row.get("note_path", ""),
            expected_prefix="practice/ladders/",
            issues=issues,
        )
        validate_page_route(
            f"Generated repo row {code!r} ladder_path",
            row.get("ladder_path", ""),
            expected_prefix="practice/ladders/",
            issues=issues,
        )
        validate_page_route(
            f"Generated repo row {code!r} tutorial_path",
            row.get("tutorial_path", ""),
            expected_prefix="topics/",
            issues=issues,
            allow_blank=True,
        )


USACO_CPID_RE = re.compile(r"^https?://(?:www\.)?usaco\.org/index\.php\?(?=.*page=viewproblem2)(?=.*cpid=(\d+)).*$")
USACO_DIVISIONS = {"bronze", "silver", "gold", "platinum"}
USACO_CONTESTS = {"dec", "jan", "feb", "open", "first", "second", "third"}


# archive-editorial: an editorial published in the official archive that does not say it is the organizers' own.
CONTEST_TOPIC_SOURCES = {"editorial", "archive-editorial", "guide", "repo", "vnoi-wiki", "vnoi-tags", "vnoj-editorial"}
CONTEST_URL_BLOCKLIST = ("apio-olympiad.org", "ceoi.sk")  # the old APIO domain serves a gambling site (2026-12-03); ceoi.sk, the CEOI 2019 host, serves spam (2026-12-04)
# Tasks per round of each series, when it is fixed: (first year, last year) -> count.
# (years, tasks per round[, round ids the rule applies to]); without round ids the rule applies to every round.
CONTEST_ROUND_SIZES = {
    "ioi": [((2010, 2010), 4), ((2011, 9999), 3)],
    "apio": [((2013, 9999), 3)],
    "voi": [((2011, 9999), 3)],
    # JOI: Final Round 5 tasks (the 2026 Semifinal Stage 6); camp days 3 tasks, day 1 had 4 in 2013-2015.
    "joi": [((2013, 9999), 5, {"ho"}), ((2026, 9999), 6, {"sf"}), ((2013, 2015), 4, {"d1"}), ((2016, 9999), 3, {"d1"}), ((2013, 9999), 3, {"d2", "d3", "d4"})],
    # VOI TST on VNOJ: two days of four tasks in 2018, of three tasks from 2022 on. VNOI Cup rounds vary in size.
    "voi-tst": [((2018, 2018), 4), ((2019, 9999), 3)],
    # BOI: two days of three tasks; four a day in 2011.
    "boi": [((2010, 2010), 3), ((2011, 2011), 4), ((2012, 9999), 3)],
    # CEOI: two days of three tasks.
    "ceoi": [((2010, 9999), 3)],
    # EGOI: two days of four tasks.
    "egoi": [((2021, 9999), 4)],
    # EJOI: two days of three tasks.
    "ejoi": [((2017, 9999), 3)],
}


def validate_contest_archives(topic_resources: dict[str, dict], issues: list[str]) -> None:
    """data/contests/*.json (read by the contests/ pages): ids unique across series, rounds exist, task counts match the
    contest format, every topic exists and has a known source (editorial topics need a ref and a quote), at most three
    topics per task, a "no_topic" reason only on a task without topics, only http(s) URLs and none on the blocklist."""
    seen_ids: dict[str, str] = {}
    for path in sorted((DATA_DIR / "contests").glob("*.json")):
        data = load_json(path)
        label = f"data/contests/{path.name}"
        series = data.get("series")
        if series != path.stem:
            append_issue(issues, f"{label}: series {series!r} must match the file name.")

        def check_url(where: str, url: object) -> None:
            if not isinstance(url, str) or not re.match(r"https?://", url):
                append_issue(issues, f"{label} {where}: bad URL {url!r}.")
            elif any(b in url for b in CONTEST_URL_BLOCKLIST):
                append_issue(issues, f"{label} {where}: blocked domain in {url!r}.")

        rounds: dict[tuple[int, str], int] = {}
        for edition in data.get("editions", []):
            year = edition.get("year")
            if "section" in edition and not (isinstance(edition["section"], str) and edition["section"].strip()):
                append_issue(issues, f"{label} edition {year}: section must be a non-empty string.")
            for key, url in (edition.get("links") or {}).items():
                check_url(f"edition {year} {key}", url)
            for rnd in edition.get("rounds", []):
                rounds[(year, rnd.get("id"))] = 0
                for key, url in (rnd.get("links") or {}).items():
                    check_url(f"edition {year} round {rnd.get('id')} {key}", url)
        for problem in data.get("problems", []):
            pid = problem.get("id")
            where = f"problem {pid!r}"
            if not isinstance(pid, str) or not pid.startswith(f"{series}-"):
                append_issue(issues, f"{label} {where}: id must start with '{series}-'.")
            if pid in seen_ids:
                append_issue(issues, f"{label} {where}: duplicate id (also in {seen_ids[pid]}).")
            seen_ids[pid] = label
            key = (problem.get("year"), problem.get("round"))
            if key not in rounds:
                append_issue(issues, f"{label} {where}: no round {key[1]!r} in edition {key[0]!r}.")
            else:
                rounds[key] += 1
            if not str(problem.get("name", "")).strip():
                append_issue(issues, f"{label} {where}: empty name.")
            for k, url in (problem.get("links") or {}).items():
                check_url(f"{where} link {k}", url)
            topics = problem.get("topics", [])
            if not isinstance(topics, list) or len(topics) > 3:
                append_issue(issues, f"{label} {where}: topics must be a list of at most three.")
                continue
            if "no_topic" in problem and (topics or not (isinstance(problem["no_topic"], str) and problem["no_topic"].strip())):
                append_issue(issues, f"{label} {where}: no_topic must be a reason, on a task without topics.")
            slugs = [t.get("slug") for t in topics]
            if len(set(slugs)) != len(slugs):
                append_issue(issues, f"{label} {where}: repeated topic.")
            for t in topics:
                if t.get("slug") not in topic_resources:
                    append_issue(issues, f"{label} {where}: unknown topic slug {t.get('slug')!r}.")
                if t.get("source") not in CONTEST_TOPIC_SOURCES:
                    append_issue(issues, f"{label} {where}: topic source must be one of {sorted(CONTEST_TOPIC_SOURCES)}.")
                if t.get("source") in ("editorial", "archive-editorial", "vnoj-editorial") and not (t.get("ref") and t.get("quote")):
                    append_issue(issues, f"{label} {where}: an editorial topic needs a ref and a quote.")
                if t.get("checked") not in (None, "agent", "teacher"):
                    append_issue(issues, f"{label} {where}: checked must be 'agent' or 'teacher'.")
        for (year, rnd), count in rounds.items():
            for rule in CONTEST_ROUND_SIZES.get(series, []):
                (lo, hi), size = rule[0], rule[1]
                if lo <= (year or 0) <= hi and (len(rule) < 3 or rnd in rule[2]) and count != size:
                    append_issue(issues, f"{label}: {year} {rnd} has {count} tasks, expected {size}.")


def validate_usaco_index(topic_resources: dict[str, dict], external_problem_pools: dict, issues: list[str]) -> None:
    """data/usaco-index.json (optional, read by the practice/usaco page): topic slugs exist, ids are unique,
    contest rows are well formed, and every curated USACO problem in the pools has the archive's name."""
    path = DATA_DIR / "usaco-index.json"
    if not path.exists():
        return
    data = load_json(path)
    label = "data/usaco-index.json"

    def check_topics(where: str, slugs: object) -> None:
        if not isinstance(slugs, list):
            append_issue(issues, f"{label} {where}: topics must be a list.")
            return
        for slug in slugs:
            if slug not in topic_resources:
                append_issue(issues, f"{label} {where}: unknown topic slug {slug!r}.")

    module_ids: set[str] = set()
    for module in data.get("guide_modules", []):
        mid = module.get("id", "")
        if mid in module_ids:
            append_issue(issues, f"{label}: duplicate Guide module {mid!r}.")
        module_ids.add(mid)
        if not str(module.get("url", "")).startswith("https://usaco.guide/"):
            append_issue(issues, f"{label} module {mid!r}: url must start with https://usaco.guide/.")
        check_topics(f"module {mid!r}", module.get("topics"))

    names: dict[int, str] = {}
    per_round: Counter = Counter()
    for problem in data.get("contests", {}).get("problems", []):
        cpid = problem.get("cpid")
        where = f"problem cpid={cpid}"
        if not isinstance(cpid, int) or cpid in names:
            append_issue(issues, f"{label} {where}: cpid must be a unique integer.")
            continue
        names[cpid] = problem.get("name", "")
        if problem.get("division") not in USACO_DIVISIONS or problem.get("contest") not in USACO_CONTESTS:
            append_issue(issues, f"{label} {where}: bad division or contest.")
        if not re.fullmatch(r"\d{4}-\d{2}", str(problem.get("season", ""))) or problem.get("number") not in (1, 2, 3):
            append_issue(issues, f"{label} {where}: bad season or problem number.")
        per_round[(problem.get("season"), problem.get("contest"), problem.get("division"))] += 1
        for mid in problem.get("guide_modules", []):
            if mid not in module_ids:
                append_issue(issues, f"{label} {where}: unknown Guide module {mid!r}.")
        check_topics(where, problem.get("topics"))
    for key, count in per_round.items():
        if count > 3:
            append_issue(issues, f"{label}: {count} problems in one round {key}.")

    task_ids: set[str] = set()
    for task in data.get("training", {}).get("tasks", []):
        tid = task.get("id", "")
        if tid in task_ids:
            append_issue(issues, f"{label}: duplicate Training task {tid!r}.")
        task_ids.add(tid)
        if not str(task.get("section", "")).startswith(f"{task.get('chapter')}."):
            append_issue(issues, f"{label} task {tid!r}: section does not match chapter.")
        if task.get("luogu") and not re.fullmatch(r"P\d+", task["luogu"]):
            append_issue(issues, f"{label} task {tid!r}: luogu must be a problem id like P1200.")
        check_topics(f"task {tid!r}", task.get("topics"))

    # Curated USACO problems must carry the archive's name (only for problems inside the indexed range).
    for slug, problems in external_problem_pools.items():
        for problem in problems if isinstance(problems, list) else []:
            match = USACO_CPID_RE.match(clean_value(problem.get("url", "")))
            if not match or int(match.group(1)) not in names:
                continue
            want = names[int(match.group(1))]
            if comparison_key(problem.get("title", "")) != comparison_key(want):
                append_issue(issues, f"external-problem-pools {slug!r}: USACO cpid {match.group(1)} is {want!r}, not {problem.get('title')!r}.")


def validate_catalog_inputs() -> None:
    required_files = [
        PROBLEM_OVERRIDES,
        TOPIC_RESOURCES,
        EXTERNAL_PROBLEM_POOLS,
    ]

    issues: list[str] = []
    for path in required_files:
        if not path.exists():
            append_issue(issues, f"Required data file is missing: {path.relative_to(ROOT).as_posix()}")

    topic_resources = load_json(TOPIC_RESOURCES)
    problem_overrides = load_json(PROBLEM_OVERRIDES)
    external_problem_pools = load_json(EXTERNAL_PROBLEM_POOLS)

    validate_topic_resources(topic_resources, issues)
    note_records = collect_note_records(topic_resources, issues)
    validate_problem_overrides(problem_overrides, note_records, topic_resources, issues)
    validate_external_problem_pools(external_problem_pools, topic_resources, issues)
    validate_problem_set(topic_resources, external_problem_pools, issues)
    validate_usaco_index(topic_resources, external_problem_pools, issues)
    validate_contest_archives(topic_resources, issues)

    if not issues:
        generated_rows = build_problem_rows()
        validate_generated_problem_rows(generated_rows, topic_resources, issues)

    raise_for_issues(issues)


def problem_page_key(url: str) -> str:
    """Same problem page, same key: canonicalUrl() of web/src/components/finder/progress.ts (always https)."""
    return re.sub(r"^http:", "https:", canonical_problem_url(url))


def check_ladder_summaries(repo_rows: list[dict], issues: list[str]) -> None:
    """Every problem of a Practice Ladder shows a statement summary: from its solved note, from a `summary` prop, or
    from data/problem-summaries.json (EN and VI)."""
    path = DATA_DIR / "problem-summaries.json"
    stored = load_json(path).get("summaries", {}) if path.exists() else {}
    known = {problem_page_key(url) for url, text in stored.items() if text.get("en") and text.get("vi")}
    known |= {problem_page_key(row["judge_url"]) for row in repo_rows if row.get("judge_url")}
    for page in sorted((CONTENT_DIR / "topics").rglob("*.mdx")):
        for entry in ladder_entries_of_page(page):
            url = entry["url"]
            if is_http_url(url) and not entry.get("summary") and problem_page_key(url) not in known:
                append_issue(issues, f"{repo_rel(page)}: ladder problem {url} has no solved note and no summary "
                                     "(write one in data/summaries-incoming/, then scripts/consistency/merge_summaries.py).")


def check_pool_names(external_problem_pools: dict[str, list[dict]], issues: list[str]) -> None:
    """One problem that sits in the pools of several topics has one title, one source and one URL form."""
    groups: dict[str, list[dict]] = {}
    for rows in external_problem_pools.values():
        for row in rows:
            groups.setdefault(problem_page_key(row.get("url", "")), []).append(row)
    for key, rows in groups.items():
        for field in ("title", "source", "url"):
            values = sorted({clean_value(row.get(field, "")) for row in rows})
            if len(values) > 1:
                append_issue(issues, f"external-problem-pools: {key} has more than one {field}: {', '.join(map(repr, values))}.")


def check_reader_data() -> None:
    """The checks of --check that do not stop a regeneration."""
    issues: list[str] = []
    check_ladder_summaries(build_problem_rows(), issues)
    check_pool_names(load_json(EXTERNAL_PROBLEM_POOLS), issues)
    raise_for_issues(issues)


def generated_output_relpaths() -> list[str]:
    return [path.relative_to(ROOT).as_posix() for path in GENERATED_OUTPUT_PATHS]


def ensure_generated_outputs_are_in_sync() -> None:
    command = ["git", "diff", "--exit-code", "--"] + generated_output_relpaths()
    try:
        result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, check=False)
    except FileNotFoundError as exc:
        raise ValidationError("git is required for --check but was not found in PATH.") from exc

    if result.returncode == 0:
        untracked_command = ["git", "ls-files", "--others", "--exclude-standard", "--"] + generated_output_relpaths()
        untracked_result = subprocess.run(untracked_command, cwd=ROOT, capture_output=True, text=True, check=False)
        untracked = [line for line in untracked_result.stdout.splitlines() if line.strip()]
        if not untracked:
            return
        raise ValidationError(
            "Generated catalog outputs include untracked files. "
            "Run `python3 scripts/generate_problem_catalog.py` and commit the updated files.\n"
            + "\n".join(untracked)
        )

    diff_output = "\n".join(part for part in [result.stdout.strip(), result.stderr.strip()] if part)
    raise ValidationError(
        "Generated catalog outputs are out of date. "
        "Run `python3 scripts/generate_problem_catalog.py` and commit the updated files.\n"
        + diff_output
    )


def build_problem_rows() -> list[dict]:
    overrides = load_json(PROBLEM_OVERRIDES)
    topic_resources = load_json(TOPIC_RESOURCES)
    rows: list[dict] = []

    for note_path in iter_problem_note_paths():
        meta = parse_metadata(note_path)
        note_route = route_of_content_file(note_path)
        primary_slug = primary_slug_from_note(note_route)
        ladder_path = ladder_route_of_note(note_route)
        tutorial_path = topic_resources.get(primary_slug, {}).get("topic_path", default_tutorial_path(primary_slug))

        code, short_title = note_title_fields(meta.get("Title", note_path.stem.upper()), note_path)
        entry_override = overrides.get(code, {})

        topic_tags = unique([primary_slug] + entry_override.get("topic_tags", []))
        patterns = unique(entry_override.get("patterns", []))
        tracks = unique(entry_override.get("tracks", []))
        secondary_topics = split_csvish(meta.get("Secondary topics", ""))

        rows.append(
            {
                "code": code,
                "title": short_title,
                "full_title": meta.get("Title", f"{code} - {short_title}"),
                "judge": clean_value(meta.get("Judge / source", "")),
                "judge_url": extract_url(meta.get("Original URL", "")),
                "main_topic": display_label_for_slug(primary_slug, topic_resources),
                "secondary_topics": secondary_topics,
                "difficulty": normalize_difficulty(meta.get("Difficulty", "")),
                "status": clean_value(meta.get("Status", "")),
                "primary_slug": primary_slug,
                "topic_tags": topic_tags,
                "patterns": patterns,
                "tracks": tracks,
                "note_path": note_route,
                "ladder_path": ladder_path,
                "tutorial_path": tutorial_path,
                "solution_url": extract_url(meta.get("Solution file", "")),
            }
        )
        if vietnamese_statement(rows[-1]["judge"], rows[-1]["judge_url"]):
            rows[-1]["vi"] = True

    rows.sort(key=lambda row: (row["primary_slug"], row["code"]))
    return rows


def write_problem_catalog_json(rows: list[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    PROBLEM_JSON.write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def normalize_external_problem(slug: str, problem: dict) -> dict:
    source = normalize_source(problem.get("source", ""))
    difficulty = normalize_difficulty(problem.get("difficulty", ""))
    tracks = normalize_track_list(slug, source, problem.get("tracks", []))
    styles = normalize_descriptor_list(problem.get("styles", []), aliases=STYLE_ALIASES, humanize=True)
    return {
        "title": problem["title"],
        "url": problem["url"],
        "source": source,
        "difficulty": difficulty,
        "tracks": tracks,
        "tags": normalize_tag_list(slug, source, tracks, problem.get("tags", [])),
        "styles": styles,
        "prerequisites": normalize_prerequisite_list(slug, tracks, problem.get("prerequisites", [])),
        "bucket": normalize_bucket(problem.get("bucket", "core")),
        "why_fit": clean_value(problem.get("why_fit", "")),
    }


def bucket_sort_key(bucket: str) -> tuple[int, str]:
    if bucket in BUCKET_ORDER:
        return BUCKET_ORDER.index(bucket), bucket
    return len(BUCKET_ORDER), bucket


def bucket_label(bucket: str) -> str:
    return BUCKET_LABELS.get(bucket, format_display_label(bucket.replace("-", " ")))


def flatten_external_problem_rows(topic_resources: dict[str, dict], external_problem_pools: dict[str, list[dict]]) -> list[dict]:
    rows: list[dict] = []
    for slug, problems in external_problem_pools.items():
        title = display_label_for_slug(slug, topic_resources)
        for problem in problems:
            normalized = normalize_external_problem(slug, problem)
            rows.append(
                {
                    "slug": slug,
                    "topic": title,
                    "title": normalized["title"],
                    "url": normalized["url"],
                    "source": normalized["source"],
                    "difficulty": normalized["difficulty"],
                    "tracks": normalized["tracks"],
                    "tags": normalized["tags"],
                    "styles": normalized["styles"],
                    "prerequisites": normalized["prerequisites"],
                    "bucket": normalized["bucket"],
                    "why_fit": normalized["why_fit"],
                }
            )
            if vietnamese_statement(normalized["source"], normalized["url"]):
                rows[-1]["vi"] = True
    rows.sort(
        key=lambda row: (
            row["slug"],
            bucket_sort_key(row["bucket"]),
            difficulty_sort_key(row["difficulty"]),
            row["title"],
        )
    )
    return rows


LADDER_TIERS = {"Easy": "easy", "Medium": "medium", "Hard": "hard"}
_JS_STR = r"'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\""
LADDER_ENTRY = re.compile(r"\{((?:[^{}'\"]|" + _JS_STR + r")*)\}")
LADDER_FIELD = re.compile(r"(\w+):\s*(" + _JS_STR + r"|-?[\d.]+|true|false)")
LADDER_BLOCK = re.compile(r"<ProblemList\b(.*?)/>", re.S)


def _js_value(raw: str) -> object:
    if raw[0] in "'\"":
        return re.sub(r"\\(.)", r"\1", raw[1:-1])
    if raw in ("true", "false"):
        return raw == "true"
    return float(raw) if "." in raw else int(raw)


def ladder_entries_of_page(path: Path) -> list[dict]:
    """The Easy / Medium / Hard ProblemList entries of a topic page's `## Practice Ladder` section, in page order.
    Same reading as web/src/components/visual/progress-belt/ladder-items.ts (the ladder belt)."""
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8")
    start = re.search(r"^## Practice Ladder\s*$", text, re.M)
    if not start:
        return []
    rest = text[start.end():]
    nxt = re.search(r"^## ", rest, re.M)
    section = rest[: nxt.start()] if nxt else rest
    out: list[dict] = []
    for block in LADDER_BLOCK.finditer(section):
        body = block.group(1)
        title = re.search(r'title="([^"]+)"', body)
        tier = LADDER_TIERS.get(title.group(1).strip().title()) if title else None
        if not tier:
            continue
        lst = body.find("problems={[")
        if lst < 0:
            continue
        for entry in LADDER_ENTRY.finditer(body[lst + len("problems={["):]):
            fields = {m.group(1): _js_value(m.group(2)) for m in LADDER_FIELD.finditer(entry.group(1))}
            if fields.get("url"):
                fields["tier"] = tier
                out.append(fields)
    return out


def ladder_why_fit(note: str) -> str:
    """The ladder note as Finder text: plain (no $math$, code ticks or emphasis marks)."""
    text = clean_value(note)
    if re.match(r"(?i)^the motivating problem\b", text):
        return "The motivating problem of the topic page, solved in full there" + re.sub(
            r"(?i)^the motivating problem(, solved in full above)?", "", text
        )
    text = re.sub(r"\$([^$]*)\$", r"\1", text)
    text = text.replace("`", "").replace("**", "").replace("\\le", "≤").replace("\\ge", "≥")
    return text[:1].upper() + text[1:] if text else "On the topic's Practice Ladder."


def merge_ladders_into_pools(
    topic_resources: dict[str, dict], external_problem_pools: dict[str, list[dict]], repo_rows: list[dict]
) -> tuple[dict[str, list[dict]], Counter]:
    """Pools for the Finder with the topic page's Practice Ladder as the tier source (frame 2026-12-13: the ladder is
    the only tiered problem list). A pool row whose URL is on its topic's ladder takes the ladder tier; a ladder
    problem missing from the pool gets a generated row (bucket "ladder", why_fit = the ladder note). Rows of hand
    pools that are not on the ladder stay as they are. Ladder entries that link a repo note (relative URL) or a judge
    URL that a repo note already has are in problem-catalog.json and are skipped. Pool rows keep their title and URL,
    so Finder ids (x:slug|title|url) and readers' marks do not change."""
    repo_urls = {canonical_problem_url(r.get("judge_url", "")) for r in repo_rows if r.get("judge_url")}
    merged: dict[str, list[dict]] = {}
    stats: Counter = Counter()
    for slug, rows in external_problem_pools.items():
        topic_path = topic_resources.get(slug, {}).get("topic_path", "")
        page = CONTENT_DIR / f"{topic_path}.mdx"
        if not page.exists():
            page = CONTENT_DIR / topic_path / "index.mdx"
        entries = ladder_entries_of_page(page) if topic_path else []
        tier_of: dict[str, str] = {}
        for e in entries:
            if is_http_url(e["url"]):
                tier_of.setdefault(canonical_problem_url(e["url"]), e["tier"])
        out: list[dict] = []
        have: set[str] = set()
        for row in rows:
            key = canonical_problem_url(row.get("url", ""))
            have.add(key)
            tier = tier_of.get(key)
            if tier and row.get("difficulty") != "theory" and normalize_difficulty(row.get("difficulty", "")) != tier:
                row = {**row, "difficulty": tier}
                stats["tier synced"] += 1
            out.append(row)
        for e in entries:
            url = e["url"]
            if not is_http_url(url):
                continue
            key = canonical_problem_url(url)
            if key in have or key in repo_urls:
                continue
            have.add(key)
            out.append(
                {
                    "title": clean_value(e.get("name", "")) or url,
                    "url": url,
                    "source": clean_value(e.get("judge", "")) or "Other",
                    "difficulty": e["tier"],
                    "tracks": [],
                    "tags": [],
                    "styles": [],
                    "prerequisites": [],
                    "bucket": "ladder",
                    "why_fit": ladder_why_fit(str(e.get("note", ""))),
                }
            )
            stats["ladder row added"] += 1
        merged[slug] = out
    return merged, stats


def write_external_problem_catalog_json(rows: list[dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    EXTERNAL_PROBLEM_JSON.write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def write_csv(rows: list[dict]) -> None:
    OUTPUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_CSV.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(
            fh,
            fieldnames=[
                "code",
                "title",
                "full_title",
                "judge",
                "judge_url",
                "main_topic",
                "primary_slug",
                "topic_tags",
                "secondary_topics",
                "patterns",
                "tracks",
                "difficulty",
                "status",
                "note_path",
                "ladder_path",
                "tutorial_path",
                "solution_url",
            ],
            lineterminator="\n",
            extrasaction="ignore",  # the JSON-only "vi" flag
        )
        writer.writeheader()
        for row in rows:
            writer.writerow(
                {
                    **row,
                    "topic_tags": " | ".join(row["topic_tags"]),
                    "secondary_topics": " | ".join(row["secondary_topics"]),
                    "patterns": " | ".join(row["patterns"]),
                    "tracks": " | ".join(row["tracks"]),
                }
            )


def write_external_csv(rows: list[dict]) -> None:
    EXTERNAL_OUTPUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with EXTERNAL_OUTPUT_CSV.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(
            fh,
            fieldnames=[
                "slug",
                "topic",
                "title",
                "url",
                "source",
                "difficulty",
                "bucket",
                "tracks",
                "tags",
                "styles",
                "prerequisites",
                "why_fit",
            ],
            lineterminator="\n",
            extrasaction="ignore",  # the JSON-only "vi" flag
        )
        writer.writeheader()
        for row in rows:
            writer.writerow(
                {
                    **row,
                    "tracks": " | ".join(row["tracks"]),
                    "tags": " | ".join(row["tags"]),
                    "styles": " | ".join(row["styles"]),
                    "prerequisites": " | ".join(row["prerequisites"]),
                }
            )


# ---------------------------------------------------------------- topic catalog (Problem Finder)

def compact_sources(sources: list[dict[str, object]]) -> list[dict[str, str]]:
    return [{"label": str(s["label"]), "url": str(s["url"]), "kind": normalized_source_kind(s)} for s in sources]


def build_topic_catalog(rows: list[dict], topic_resources: dict[str, dict], external_problem_pools: dict[str, list[dict]]) -> dict:
    """Per-topic reference card read by the Problem Finder (it replaced the generated topic-map pages):
    summary, tutorial and ladder routes, microtopics, learning / practice / follow-up sources, repo companions."""
    repo_count: Counter[str] = Counter()
    for row in rows:
        for slug in row["topic_tags"]:
            repo_count[slug] += 1

    def sort_key(slug: str) -> tuple[int, str]:
        area = slug.split("/", 1)[0]
        return (AREA_ORDER.index(area) if area in AREA_ORDER else len(AREA_ORDER), slug)

    catalog: dict[str, dict] = {}
    for slug in sorted(topic_resources, key=sort_key):
        entry = topic_resources[slug]
        learning = filter_duplicate_source_urls(entry.get("learning_sources", []), urls_to_skip=set())
        learning_urls = {canonical_problem_url(source.get("url", "")) for source in learning}
        practice, follow_up = split_follow_up_sources(entry.get("practice_sources", []))
        practice = filter_duplicate_source_urls(practice, urls_to_skip=learning_urls)
        follow_up = filter_duplicate_source_urls(follow_up, urls_to_skip=learning_urls)
        card: dict[str, object] = {"title": entry["title"], "summary": entry.get("summary", "")}
        if entry.get("topic_path"):
            card["topic_path"] = entry["topic_path"]
        if entry.get("ladder_path"):
            card["ladder_path"] = entry["ladder_path"]
        card["microtopics"] = entry.get("microtopics", [])
        card["learning"] = compact_sources(learning)
        card["practice"] = compact_sources(practice)
        card["follow_up"] = compact_sources(follow_up)
        card["companions"] = [
            {"label": c["label"], "path": c["path"], "kind": c["kind"]} for c in entry.get("repo_companions", [])
        ]
        card["repo_problems"] = repo_count.get(slug, 0)
        card["external_problems"] = len(external_problem_pools.get(slug, []))
        catalog[slug] = card
    return catalog


def write_topic_catalog_json(catalog: dict) -> None:
    TOPIC_CATALOG_JSON.parent.mkdir(parents=True, exist_ok=True)
    TOPIC_CATALOG_JSON.write_text(json.dumps(catalog, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def generate_catalog_outputs() -> None:
    rows = build_problem_rows()
    topic_resources = load_json(TOPIC_RESOURCES)
    external_problem_pools, _ = merge_ladders_into_pools(topic_resources, load_json(EXTERNAL_PROBLEM_POOLS), rows)
    external_rows = flatten_external_problem_rows(topic_resources, external_problem_pools)
    write_problem_catalog_json(rows)
    write_external_problem_catalog_json(external_rows)
    write_csv(rows)
    write_external_csv(external_rows)
    write_topic_catalog_json(build_topic_catalog(rows, topic_resources, external_problem_pools))


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Validate, generate, and check the repo's problem and topic catalogs."
    )
    parser.add_argument(
        "--validate-only",
        action="store_true",
        help="Validate catalog inputs and generated-row invariants without writing output files.",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Regenerate outputs and fail if tracked generated files change, a ladder problem has no summary, or one "
        "problem has two names in the pools.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    validate_catalog_inputs()
    if args.validate_only:
        return

    generate_catalog_outputs()
    if args.check:
        ensure_generated_outputs_are_in_sync()
        check_reader_data()


if __name__ == "__main__":
    main()
