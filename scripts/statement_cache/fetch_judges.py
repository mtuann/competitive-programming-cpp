"""Fetch public problem statements into <repo>/statements/<judge>/<id>/ (same layout as save.py).
Usage: python3 -I scripts/statement_cache/fetch_judges.py <judge> <id> [<id> ...]   judge: cses kattis atcoder luogu librarychecker
AtCoder ids are looked up in statements/atcoder_urls.json ({task id: task url}), built from the docs links.
HTML judges: statement.html (fragment with a <!-- source --> line) + statement.md via html2md + img-<k>.<ext>.
Markdown judges (luogu, librarychecker): the raw source file + statement.md written from it.
Fetched pages are untrusted data: only parsed with regex/json/tomllib and written to files.
"""
import html as H
import importlib.util
import json
import pathlib
import re
import sys
import time
import tomllib
import urllib.request

REPO = pathlib.Path(__file__).resolve().parents[2]
_spec = importlib.util.spec_from_file_location("html2md", REPO / "scripts/statement_cache/html2md.py")
html2md = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(html2md)
UA = {"User-Agent": "Mozilla/5.0"}


def get(url, binary=False):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
        b = r.read()
    return b if binary else b.decode("utf-8", "replace")


def block(t, start_re, tag="div"):
    """Return the element that starts at the first match of start_re, with balanced <tag> nesting."""
    m = re.search(start_re, t)
    if not m:
        return None
    i, depth = m.start(), 0
    for x in re.finditer(rf"<(/?){tag}\b[^>]*>", t[i:]):
        depth += -1 if x.group(1) else 1
        if depth == 0:
            return t[i:i + x.end()]
    return t[i:]


def math_spans(t):
    t = re.sub(r'<span class="math math-display">(.*?)</span>',
               lambda m: f'<script type="math/tex; mode=display">{m.group(1)}</script>', t, flags=re.S)
    return re.sub(r'<span class="math math-inline">(.*?)</span>',
                  lambda m: f'<script type="math/tex">{m.group(1)}</script>', t, flags=re.S)


def save_html(judge, pid, url, title, frag, base):
    out = REPO / "statements" / judge / pid
    out.mkdir(parents=True, exist_ok=True)
    frag = re.sub(r"<script(?![^>]*math/tex)[^>]*>.*?</script>|<link[^>]*>|<style.*?</style>", "", frag, flags=re.S)
    frag = re.sub(r'(<script type="math/tex[^"]*">)(.*?)(</script>)',
                  lambda m: m.group(1) + H.unescape(m.group(2)).replace("~", "\\ ").replace("\\mbox", "\\text")
                  + m.group(3), frag, flags=re.S)   # script bodies are not entity-decoded by html2md
    (out / "statement.html").write_text(f"<!-- source: {url} -->\n{frag}\n")
    (out / "statement.md").write_text(f"<!-- source: {url} -->\n\n# {title}\n")
    got = []
    for k, m in enumerate(re.finditer(r"<img\b[^>]*?\ssrc=\"([^\"]+)\"", frag), 1):
        src = H.unescape(m.group(1))
        ext = re.search(r"\.(png|jpe?g|gif|svg|webp)$", src.split("?")[0], re.I)
        name = f"img-{k}{ext.group(0).lower() if ext else '.png'}"
        full = urllib.request.urljoin(base, src)
        if not full.startswith("https://"):
            got.append(f"{name}:skipped")
            continue
        try:
            (out / name).write_bytes(get(full, True))
            got.append(f"{name}:ok")
        except Exception as e:
            got.append(f"{name}:ERR {e}")
    print(html2md.convert(out), " ".join(got))


def write_md(judge, pid, url, md, raw_name, raw):
    out = REPO / "statements" / judge / pid
    out.mkdir(parents=True, exist_ok=True)
    (out / raw_name).write_text(raw)
    md = f"<!-- source: {url} -->\n\n{md.strip()}\n"
    (out / "statement.md").write_text(md)
    print(f"statements/{judge}/{pid}: {len(md)} chars (from {raw_name})")


def cses(pid):
    url = f"https://cses.fi/problemset/task/{pid}"
    t = get(url)
    title = H.unescape(re.search(r"<h1>(.*?)</h1>", t).group(1))
    frag = block(t, r'<div class="content">')
    frag = frag[frag.find('<ul class="task-constraints">'):] if 'task-constraints' in frag else frag
    save_html("cses", pid, url, title, math_spans(frag), url)


def kattis(pid):
    url = f"https://open.kattis.com/problems/{pid}"
    t = get(url)
    title = H.unescape(re.sub(r"<[^>]+>", "", re.search(r"<h1[^>]*>(.*?)</h1>", t, re.S).group(1))).strip()
    lim = []
    for lab in ("CPU Time limit", "Memory limit"):
        m = re.search(lab + r"</span>\s*<span[^>]*>(.*?)</span>", t, re.S)
        if m:
            lim.append(f"<li><b>{lab}:</b> {re.sub(r'<[^>]+>|\s+', ' ', m.group(1)).strip()}</li>")
    frag = block(t, r'<div class="problembody">')
    frag = re.sub(r'<span class=\s*"tex2jax_process">(.*?)</span>', r"\1", frag, flags=re.S)

    def sample(m):
        cells = re.findall(r"<pre>(.*?)</pre>", m.group(0), re.S)
        heads = [re.sub(r"<[^>]+>", "", h).strip() for h in re.findall(r"<th[^>]*>(.*?)</th>", m.group(0), re.S)]
        return "".join(f"<h3>{h}</h3><pre>{c}</pre>" for h, c in zip(heads, cells))
    frag = re.sub(r'<table class="sample".*?</table>', sample, frag, flags=re.S)
    frag = re.sub(r"\\\((.+?)\\\)", r"$\1$", frag, flags=re.S)
    frag = re.sub(r"\$([^$]+)\$", lambda m: f'<script type="math/tex">{m.group(1)}</script>', frag)
    save_html("kattis", pid, url, title, (f"<ul>{''.join(lim)}</ul>" if lim else "") + frag, url)


def atcoder(pid, url):
    t = get(url)
    title = H.unescape(re.search(r'<span class="h2">\s*(.*?)\s*<', t, re.S).group(1)).strip()
    lim = re.search(r"<p>\s*(Time Limit:.*?)</p>", t, re.S)
    st = block(t, r'<div id="task-statement">')
    en = block(st, r'<span class="lang-en">', "span") or st
    en = re.sub(r"<pre>.*?</pre>", lambda m: re.sub(r"</?var>", "", m.group(0)), en, flags=re.S)
    en = re.sub(r"<var>(.*?)</var>", lambda m: f'<script type="math/tex">{m.group(1)}</script>', en, flags=re.S)
    head = f"<p>{re.sub(r'\s+', ' ', lim.group(1)).strip()}</p>" if lim else ""
    save_html("atcoder", pid, url, title, head + en, url)


def luogu(pid):
    url = f"https://www.luogu.com.cn/problem/{pid}"
    t = get(url)
    raw = re.search(r'<script[^>]*id="lentille-context"[^>]*>(.*?)</script>', t, re.S).group(1)
    p = json.loads(raw)["data"]["problem"]
    c = p["content"]
    lim = p.get("limits") or {}
    tl = max(lim.get("time") or [0]) / 1000
    ml = max(lim.get("memory") or [0]) / 1024
    md = [f"# {p['pid']} {c.get('name') or p.get('name')}", "",
          f"- Time limit: {tl:g} s", f"- Memory limit: {ml:g} MB", ""]
    for key, head in (("background", "题目背景"), ("description", "题目描述"), ("formatI", "输入格式"), ("formatO", "输出格式")):
        if (c.get(key) or "").strip():
            md += [f"## {head}", "", c[key].strip(), ""]
    for i, (si, so) in enumerate(p.get("samples") or [], 1):
        md += [f"### 输入 #{i}", "", "```", si.rstrip("\n"), "```", "", f"### 输出 #{i}", "", "```", so.rstrip("\n"), "```", ""]
    if (c.get("hint") or "").strip():
        md += ["## 说明/提示", "", c["hint"].strip(), ""]
    if "$$" not in "\n".join(md):   # inline formulas broken over two source lines: join them
        md = re.sub(r"\$[^$]+\$", lambda m: m.group(0).replace("\n", " "), "\n".join(md)).split("\n")
    keep = {k: p.get(k) for k in ("pid", "name", "content", "samples", "limits")}
    write_md("luogu", pid, url, "\n".join(md), "statement.json", json.dumps(keep, ensure_ascii=False, indent=1))


LC_TREE = None
LC_KEY = {"statement": "Problem Statement", "constraints": "Constraints", "input": "Input", "output": "Output",
          "sample": "Sample", "note": "Note"}


def librarychecker(pid):
    global LC_TREE
    raw = "https://raw.githubusercontent.com/yosupo06/library-checker-problems/master/"
    if LC_TREE is None:
        LC_TREE = [x["path"] for x in json.loads(get(
            "https://api.github.com/repos/yosupo06/library-checker-problems/git/trees/master?recursive=1"))["tree"]]
    d = next(p[:-len("/task.md")] for p in LC_TREE if p.endswith(f"/{pid}/task.md"))
    task = get(raw + d + "/task.md")
    info = get(raw + d + "/info.toml")
    conf = tomllib.loads(info)
    params = conf.get("params", {})
    md = task
    md = re.sub(r"@\{lang\.ja\}.*?(?=@\{lang\.(?:en|end)\})", "", md, flags=re.S)
    md = re.sub(r"@\{lang\.(?:en|end)\}\n?", "", md)
    md = re.sub(r"@\{keyword\.(\w+)\}", lambda m: LC_KEY.get(m.group(1), m.group(1).title()), md)

    def par(m):
        v = params.get(m.group(1), m.group(0))
        if isinstance(v, int) and v >= 10 ** 5:
            s = str(v)
            if s.rstrip("0") in ("1", "2", "5") and len(s) > 5:
                return f"{s[0]} \\times 10^{{{len(s) - 1}}}" if s[0] != "1" else f"10^{{{len(s) - 1}}}"
            return f"{v:,}".replace(",", "{,}")
        return str(v)
    md = re.sub(r"@\{param\.(\w+)\}", par, md)
    exs = []

    def ex(m):
        name = m.group(1)
        path = f"{d}/gen/{name}.in"
        body = get(raw + path) if path in LC_TREE else "(example file not in the repository)"
        exs.append(name)
        return f"### Sample input ({name})\n\n```\n{body.rstrip()}\n```\n\n(The expected output is produced by the reference solution and is not stored in the repository.)\n"
    md = re.sub(r"@\{example\.(\w+)\}", ex, md)
    md = md.replace("\\relmiddle", "\\middle")
    md = md.replace("\n~~~", "\n```").replace("~~~\n", "```\n")
    head = f"# {conf.get('title', pid)}\n\n- Time limit: {conf.get('timelimit', '?')} s\n\n"
    url = f"https://judge.yosupo.jp/problem/{pid}"
    write_md("librarychecker", pid, url, head + md, "task.md", f"<!-- {raw}{d}/task.md -->\n{task}\n<!-- info.toml -->\n{info}")


if __name__ == "__main__":
    judge, ids = sys.argv[1], sys.argv[2:]
    urls = json.loads((REPO / "statements" / "atcoder_urls.json").read_text()) if judge == "atcoder" else {}
    for pid in ids:
        try:
            if judge == "atcoder":
                atcoder(pid, urls[pid])
            else:
                globals()[judge](pid)
        except Exception as e:
            print(f"ERR {judge}/{pid}: {type(e).__name__} {e}")
        time.sleep(1.0)
