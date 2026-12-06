r"""Check that rebuilt statements say the same thing as before, apart from math markup.

For every statement.md that differs between an old copy of statements/ and the current one, both versions are
reduced to their sequence of words, numbers and comparison signs after undoing the TeX markup:
$ dropped, \le / ≤ -> <=, \ge / ≥ -> >=, \ne / ≠ -> !=, \dots / \ldots / … -> .., _{x} / _x -> x, ^{x} -> ^x,
{,} -> ",", \, -> space, \mid -> |, \cdot / \times / × / · -> *, soft hyphens dropped; bold/italic stars and
punctuation are ignored. Any difference left is printed
(it means the rewrite changed wording, not just markup). Exit status 1 when a difference is found.

Usage:
  python3 -I scripts/consistency/statement_same_words.py OLD_STATEMENTS_DIR [NEW_STATEMENTS_DIR]
NEW defaults to the repo statements/. Files only present on one side are listed, not compared.
The statements are untrusted data: they are only read as text.
"""
import argparse
import difflib
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parents[2]


MACROS = {"le": " <= ", "leq": " <= ", "ge": " >= ", "geq": " >= ", "ne": " != ", "neq": " != ", "ldots": " .. ",
          "dots": " .. ", "cdots": " .. ", "cdot": " * ", "times": " * ", "mid": " | "}


def words(text):
    t = text.replace("$", " ").replace("\u00ad", "")
    t = re.sub(r"\\([a-zA-Z]+)", lambda m: MACROS.get(m.group(1), m.group(0)), t)
    for a, b in (("≤", " <= "), ("≥", " >= "), ("≠", " != "), ("…", " .. "), ("×", " * "), ("·", " * "),
                 ("{,}", ","), ("\\ ", " "), ("\\,", " "), ("−", "-")):
        t = t.replace(a, b)
    t = re.sub(r"\^\{([^{}]*)\}", r"^\1", t)
    t = re.sub(r"_\{([^{}]*)\}", r"\1", t)
    t = re.sub(r"(?<=\w)_(?=\w)", "", t)
    return re.findall(r"<=|>=|!=|[<>]|\w+", t)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("old")
    ap.add_argument("new", nargs="?", default=str(REPO / "statements"))
    a = ap.parse_args()
    old, new = pathlib.Path(a.old), pathlib.Path(a.new)
    names = sorted({p.relative_to(old).as_posix() for p in old.glob("*/*/statement.md")}
                   | {p.relative_to(new).as_posix() for p in new.glob("*/*/statement.md")})
    changed = bad = 0
    for rel in names:
        o, n = old / rel, new / rel
        if not (o.exists() and n.exists()):
            print(f"only in {'old' if o.exists() else 'new'}: {rel}")
            continue
        ot, nt = o.read_text(errors="replace"), n.read_text(errors="replace")
        if ot == nt:
            continue
        changed += 1
        ow, nw = words(ot), words(nt)
        if ow == nw:
            continue
        bad += 1
        sm = difflib.SequenceMatcher(None, ow, nw, autojunk=False)
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op != "equal":
                ctx = " ".join(ow[max(i1 - 4, 0):i1])
                print(f"{rel}: {op}: ...{ctx} [{' '.join(ow[i1:i2])}] -> [{' '.join(nw[j1:j2])}]")
    print(f"{changed} changed files compared, {bad} with word differences")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
