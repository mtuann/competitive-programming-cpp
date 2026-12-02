#!/usr/bin/env python3
"""Report the state of translations under web/src/content/docs/<locale>/.

Each translated page stores `translation.sourceHash`: the hash of the English page body it was
translated from (same algorithm as web/src/lib/translation.ts). When the English body changes,
the page shows an "outdated" banner and this script lists it.

Usage:
    python3 scripts/translation_status.py                 # summary for every locale
    python3 scripts/translation_status.py --hash web/src/content/docs/topics/x.mdx   # print hash to paste
    python3 scripts/translation_status.py --fail-on-outdated                         # CI mode
"""

from __future__ import annotations

import argparse
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "web" / "src" / "content" / "docs"
LOCALES = ["vi"]


def split_front_matter(text: str) -> tuple[str, str]:
    m = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n?", text, re.S)
    if not m:
        return "", text
    return m.group(1), text[m.end() :]


def body_hash(text: str) -> str:
    _, body = split_front_matter(text)
    normalized = re.sub(r"[ \t]+$", "", body.replace("\r\n", "\n"), flags=re.M).strip()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:12]


def stored_hash(front_matter: str) -> str | None:
    m = re.search(r"^\s*sourceHash:\s*['\"]?([0-9a-f]+)", front_matter, re.M)
    return m.group(1) if m else None


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--hash", metavar="FILE", help="print the source hash of an English page")
    parser.add_argument("--fail-on-outdated", action="store_true")
    args = parser.parse_args()

    if args.hash:
        print(body_hash(Path(args.hash).read_text(encoding="utf-8")))
        return 0

    english = sorted(p for p in DOCS.rglob("*.md*") if p.relative_to(DOCS).parts[0] not in LOCALES and p.stem != "404")
    outdated_total = 0
    for locale in LOCALES:
        translated = missing = outdated = 0
        lines = []
        for page in english:
            rel = page.relative_to(DOCS)
            target = DOCS / locale / rel
            if not target.exists():
                missing += 1
                continue
            translated += 1
            fm, _ = split_front_matter(target.read_text(encoding="utf-8"))
            want = body_hash(page.read_text(encoding="utf-8"))
            have = stored_hash(fm)
            if have != want:
                outdated += 1
                lines.append(f"  outdated: {locale}/{rel} (stored {have}, English now {want})")
        outdated_total += outdated
        print(f"[{locale}] translated {translated}/{len(english)}, outdated {outdated}, missing {missing}")
        print("\n".join(lines)) if lines else None
    return 1 if args.fail_on_outdated and outdated_total else 0


if __name__ == "__main__":
    sys.exit(main())
