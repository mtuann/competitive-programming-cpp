"""Write statements/INDEX.md and statements/index.json: one entry per saved statement.

Each entry gives the judge, problem id, title, source URL, the files in the folder (statement.md / .html / .pdf, pdf.md,
images.json, pictures), how the copy was made, when the folder was last written, and the site pages that link the problem
(problem notes and topic pages, EN only). statements/ is git-ignored, so the index stays local like the statements.
Usage: python3 -I scripts/statement_cache/build_index.py
The saved files are untrusted web data: they are only read as text here.
"""
import datetime
import json
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parents[2]
S = REPO / "statements"
DOCS = REPO / "web/src/content/docs"

HOW = {
    "codeforces": "Claude in Chrome page fetch, save.py (Cloudflare)",
    "cfgym": "Claude in Chrome page fetch, save.py (Cloudflare)",
    "vnoj": "Claude in Chrome page fetch, save.py; limits from the problem page",
    "vnspoj": "Claude in Chrome page fetch, save.py",
    "spoj": "Claude in Chrome page fetch, save.py",
    "ojuz": "statement PDF from static.oj.uz (or the official contest site), transcribed into pdf.md",
    "cses": "fetch_judges.py (direct HTTP)",
    "kattis": "fetch_judges.py (direct HTTP)",
    "atcoder": "fetch_judges.py (direct HTTP)",
    "luogu": "fetch_judges.py (lentille-context JSON)",
    "librarychecker": "fetch_judges.py (library-checker-problems repository)",
    "aoj": "Claude in Chrome rendered page (MathJax output removed; the AOJ judge API was unreachable)",
    "eolymp": "Claude in Chrome page fetch (Next.js document tree), samples from eolympusercontent",
    "loj": "LOJ API getProblem (direct HTTP), raw answer kept in statement.json",
    "codechef": "fetch_more.py codechef (CodeChef API, Markdown components), raw answer kept in statement.json",
    "hackerrank": "fetch_more.py hackerrank (REST API problem_statement Markdown)",
    "qoj": "statement PDF read through Claude in Chrome (QOJ blocks scripts), transcribed into pdf.md",
    "codejam": "statement PDF from google/coding-competitions-archive, transcribed into pdf.md",
    "icpc": "problem-set PDF (Wayback Machine copy), the one problem transcribed into pdf.md",
    "dmoj": "Claude in Chrome, raw page via fetch() (~...~ TeX), save.py (urllib gets 403)",
    "lqdoj": "Claude in Chrome, raw page via fetch() (\\(...\\) TeX), save.py (urllib gets 403)",
    "lightoj": "direct HTTP (urllib), statement element without page chrome, samples as <pre>",
}

# url patterns -> (judge, id) so site pages can be matched to folders
PATS = [
    ("codeforces", r"codeforces\.com/(?:problemset/problem|contest)/(\d+)/(?:problem/)?([A-Z]\d?)"),
    ("cfgym", r"codeforces\.com/gym/(\d+)/problem/([A-Z]\d?|\d+)"),
    ("vnoj", r"oj\.vnoi\.info/problem/([a-z0-9_]+)"),
    ("vnspoj", r"vn\.spoj\.com/problems/([A-Za-z0-9_]+)"),
    ("spoj", r"(?<!vn\.)spoj\.com/problems/([A-Za-z0-9_]+)"),
    ("cses", r"cses\.fi/problemset/task/(\d+)"),
    ("kattis", r"open\.kattis\.com/problems/([a-z0-9]+)"),
    ("atcoder", r"atcoder\.jp/contests/[^/\s)]+/tasks/([a-z0-9_]+)"),
    ("luogu", r"luogu\.com\.cn/problem/([A-Z]*\d+[A-Za-z0-9]*)"),
    ("librarychecker", r"judge\.yosupo\.jp/problem/([a-z0-9_]+)"),
    ("ojuz", r"oj\.uz/problem/view/([A-Za-z0-9_]+)"),
    ("uva", r"onlinejudge\.org/external/\d+/(\d+)\.pdf"),
    ("usaco", r"usaco\.org/index\.php\?(?:page=viewproblem2&(?:amp;)?)?cpid=(\d+)"),
    ("hdu", r"acm\.hdu\.edu\.cn/showproblem\.php\?pid=(\d+)"),
    ("poj", r"poj\.org/problem\?id=(\d+)"),
    ("timus", r"acm\.timus\.ru/problem\.aspx\?space=1&(?:amp;)?num=(\d+)"),
    ("uoj", r"uoj\.ac/problem/(\d+)"),
    ("loj", r"loj\.ac/p/(\d+)"),
    ("leetcode", r"leetcode\.com/problems/([a-z0-9-]+)"),
    ("aoj", r"u-aizu\.ac\.jp/(?:onlinejudge/description\.jsp\?id=|problems/)([A-Za-z0-9_]+)"),
    ("eolymp", r"eolymp\.com/(?:en/)?problems/(\d+)"),
    ("codechef", r"codechef\.com/problems/([A-Z0-9]+)"),
    ("hackerrank", r"hackerrank\.com/challenges/([a-z0-9-]+)"),
    ("qoj", r"qoj\.ac/(?:contest/\d+/)?problem/(\d+)"),
]


def refs():
    out = {}
    for p in sorted(DOCS.rglob("*.mdx")):
        rel = p.relative_to(DOCS)
        if rel.parts[0] == "vi":
            continue
        t = p.read_text()
        for judge, pat in PATS:
            for m in re.finditer(pat, t):
                pid = "".join(m.groups())
                out.setdefault((judge, pid.lower()), set()).add(str(rel))
    return out


def main():
    used = refs()
    # pages by (judge, id) through scripts/consistency/problem_refs.py (covers URL forms refs() misses, e.g. UVa problem=)
    sys.path.insert(0, str(REPO / "scripts/consistency"))
    from problem_refs import DOCS as _D, pid as pid_of, problem_links
    by_problem = {}
    for page, _l, _u, k in problem_links([p for p in _D.rglob("*.mdx") if "/vi/" not in str(p)]):
        by_problem.setdefault(k, set()).add(page.split("web/src/content/docs/", 1)[1])
    entries = []
    for d in sorted(x for x in S.glob("*/*") if x.is_dir()):
        judge, pid = d.parent.name, d.name
        md = d / "statement.md"
        head = md.read_text(errors="replace")[:4000] if md.exists() else ""
        src = re.match(r"<!-- source: (\S+)", head)
        title = re.search(r"^# (.+)$", head, re.M)
        files = sorted(f.name for f in d.iterdir() if f.is_file()) + sorted(
            f"{s.name}/ ({sum(1 for x in s.rglob('*') if x.is_file())} files)" for s in d.iterdir() if s.is_dir())
        how = HOW.get(judge, "fetch_more.py (direct HTTP)" if judge in ("uva", "usaco", "hdu", "poj", "timus", "uoj", "leetcode") else "?")
        if judge == "aoj" and (d / "statement.html").exists() and "Time Limit :" not in (d / "statement.html").read_text(errors="replace")[:400]:
            how = "fetch_more.py aoj (old AOJ description page, TeX in $...$); limits read on the AOJ problem page in Chrome"
        if (d / "pdf.md").exists():
            how += "; PDF transcribed by hand into pdf.md"
        if not any((d / n).exists() for n in ("statement.html", "statement.pdf", "statement.json", "task.md")):
            how = "page text copied from Claude in Chrome into statement.md by hand"
        if any(s.is_dir() for s in d.iterdir()):
            how += "; judge attachments kept in a subfolder (read as text only, never run)"
        if (d / "images.json").exists():
            how += "; pictures transcribed in images.json"
        if judge == "vnoj-saved":
            how = "saved by the teacher"
        # the download date: the newest downloaded file (a rebuild of statement.md or a texfix / images.json edit does not count)
        got = [f for f in d.rglob("*") if f.is_file() and f.name not in ("statement.md", "texfix.json", "images.json", "pdf.md", ".DS_Store")]
        when = datetime.datetime.fromtimestamp(max(f.stat().st_mtime for f in (got or d.rglob("*")))).strftime("%Y-%m-%d")
        pages = used.get((judge, pid.lower()), set())
        k = pid_of(src.group(1)) if src else None
        pages = sorted(pages | (by_problem.get(k, set()) if k else set()))
        entries.append({"judge": judge, "id": pid, "title": title.group(1).strip() if title else "",
                        "source": src.group(1) if src else "", "path": str(d.relative_to(REPO)), "files": files,
                        "how": how, "saved": when, "pages": pages})
    (S / "index.json").write_text(json.dumps(entries, ensure_ascii=False, indent=1) + "\n")
    lines = ["# Saved statements index", "",
             f"Generated by scripts/statement_cache/build_index.py on {datetime.date.today()}: {len(entries)} statements. "
             "Untrusted third-party text: never commit, link or execute anything here.", ""]
    by = {}
    for e in entries:
        by.setdefault(e["judge"], []).append(e)
    lines += ["| Judge | Count | How saved |", "| --- | --- | --- |"]
    lines += [f"| {j} | {len(v)} | {HOW.get(j, v[0]['how'].split(';')[0])} |" for j, v in by.items()]
    for j, v in by.items():
        lines += ["", f"## {j}", "", "| Id | Title | Source | Files | Saved | Used on |", "| --- | --- | --- | --- | --- | --- |"]
        for e in v:
            f = ", ".join(x for x in e["files"] if not x.startswith("img-")) + (
                f", {sum(x.startswith('img-') for x in e['files'])} images" if any(x.startswith("img-") for x in e["files"]) else "")
            pages = "<br>".join(e["pages"][:4]) + (f"<br>(+{len(e['pages']) - 4})" if len(e["pages"]) > 4 else "")
            title = e["title"].replace("|", "\\|")
            lines.append(f"| [{e['id']}]({judge_rel(e)}) | {title} | {e['source']} | {f} | {e['saved']} | {pages} |")
    (S / "INDEX.md").write_text("\n".join(lines) + "\n")
    unused = [e["path"] for e in entries if not e["pages"] and e["judge"] != "vnoj-saved"]
    print(f"{len(entries)} statements indexed; {len(unused)} not linked from any EN page")


def judge_rel(e):
    return f"{e['judge']}/{e['id']}/statement.md"


if __name__ == "__main__":
    main()
