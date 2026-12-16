"""Fetch the remaining note statements (UVa PDFs, USACO, HDU, POJ, Timus, UOJ, LOJ, LeetCode) into statements/.
Usage: python3 -I scripts/statement_cache/fetch_more.py uva:10104 usaco:759 hdu:5306 poj:2914 timus:1960 uoj:79 leetcode:<slug>
Fetched data is untrusted: only parsed with regex/json and written to files. Run with python3 -I."""
import html as H, importlib.util, json, pathlib, re, sys, time, urllib.request
REPO = pathlib.Path(__file__).resolve().parents[2]
_s = importlib.util.spec_from_file_location("html2md", REPO / "scripts/statement_cache/html2md.py")
html2md = importlib.util.module_from_spec(_s); _s.loader.exec_module(html2md)
UA = {"User-Agent": "Mozilla/5.0"}

def get(url, data=None, headers=None, enc="utf-8"):
    req = urllib.request.Request(url, data=data, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=40) as r:
        b = r.read()
    return b if enc is None else b.decode(enc, "replace")

def block(t, start_re, tag="div"):
    m = re.search(start_re, t, re.I)
    if not m: return None
    i, d = m.start(), 0
    for x in re.finditer(rf"<(/?){tag}\b[^>]*>", t[i:], re.I):
        d += -1 if x.group(1) else 1
        if d == 0: return t[i:i + x.end()]
    return t[i:]

def save_html(judge, pid, url, title, frag):
    out = REPO / "statements" / judge / pid; out.mkdir(parents=True, exist_ok=True)
    frag = re.sub(r"<script(?![^>]*math/tex)[^>]*>.*?</script>|<style.*?</style>|<link[^>]*>", "", frag, flags=re.S)
    frag = re.sub(r"\\\((.+?)\\\)", lambda m: f'<script type="math/tex">{H.unescape(m.group(1))}</script>', frag, flags=re.S)
    frag = re.sub(r"\$\$(.+?)\$\$", lambda m: f'<script type="math/tex; mode=display">{H.unescape(m.group(1))}</script>', frag, flags=re.S)
    frag = re.sub(r"(?<![\\$])\$([^$\n]+)\$", lambda m: f'<script type="math/tex">{H.unescape(m.group(1))}</script>', frag)
    (out / "statement.html").write_text(f"<!-- source: {url} -->\n{frag}\n")
    (out / "statement.md").write_text(f"<!-- source: {url} -->\n\n# {title}\n")
    got = []
    for k, m in enumerate(re.finditer(r'<img\b[^>]*?\ssrc="([^"]+)"', frag), 1):
        src = urllib.request.urljoin(url, H.unescape(m.group(1)))
        ext = re.search(r"\.(png|jpe?g|gif|svg|webp)$", src.split("?")[0], re.I)
        name = f"img-{k}{ext.group(0).lower() if ext else '.png'}"
        try: (out / name).write_bytes(get(src, enc=None)); got.append(name)
        except Exception as e: got.append(f"{name}:ERR {e}")
    print(html2md.convert(out), got)

def save_pdf(judge, pid, url):
    out = REPO / "statements" / judge / pid; out.mkdir(parents=True, exist_ok=True)
    b = get(url, enc=None)
    if not b.startswith(b"%PDF-"): print("ERR not a pdf", url); return
    (out / "statement.pdf").write_bytes(b)
    (out / "statement.md").write_text(f"<!-- source: {url} -->\n\nPDF-only statement: see statement.pdf.\n")
    print(f"statements/{judge}/{pid}: pdf {len(b)} bytes")

def uva(num):
    save_pdf("uva", num, f"https://onlinejudge.org/external/{int(num) // 100}/{num}.pdf")

def usaco(cpid):
    url = f"https://usaco.org/index.php?page=viewproblem2&cpid={cpid}"
    t = get(url)
    title = re.sub(r"<[^>]+>", " ", re.search(r"<h2>(.*?)</h2>\s*<h2>(.*?)</h2>", t, re.S).group(0))
    title = re.sub(r"\s+", " ", H.unescape(title)).strip()
    save_html("usaco", cpid, url, title, block(t, r'<div[^>]*class="problem-text"'))

def hdu(pid):
    url = f"http://acm.hdu.edu.cn/showproblem.php?pid={pid}"
    t = get(url, enc="gbk")
    title = H.unescape(re.search(r"<h1[^>]*>(.*?)</h1>", t, re.S).group(1)).strip()
    parts = re.findall(r"<div class=panel_title[^>]*>(.*?)</div>\s*<div class=panel_content>(.*?)</div><div class=panel_bottom>", t, re.S)
    lim = re.search(r"(Time Limit:.*?Memory Limit:[^<]*)", t, re.S)
    frag = (f"<p>{re.sub(r'<[^>]+>|&nbsp;', ' ', lim.group(1))}</p>" if lim else "") + "".join(
        f"<h3>{a}</h3>" + (f"<pre>{b}</pre>" if "Sample" in a else f"<div>{b}</div>") for a, b in parts)
    save_html("hdu", pid, url, title, frag)

def poj(pid):
    url = f"http://poj.org/problem?id={pid}"
    t = get(url)
    title = H.unescape(re.search(r'<div class="ptt"[^>]*>(.*?)</div>', t, re.S).group(1)).strip()
    lim = re.search(r"(Time Limit:.*?Memory Limit:.*?)</td>", t, re.S)
    parts = re.findall(r'<p class="pst">(.*?)</p>\s*(<div class="ptx"[^>]*>.*?</div>|<pre class="sio">.*?</pre>)', t, re.S)
    frag = (f"<p>{re.sub(r'<[^>]+>', ' ', lim.group(1))}</p>" if lim else "") + "".join(f"<h3>{a}</h3>{b}" for a, b in parts)
    save_html("poj", pid, url, title, frag)

def timus(num):
    url = f"https://acm.timus.ru/problem.aspx?space=1&num={num}&locale=en"
    t = get(url)
    title = H.unescape(re.search(r'class="problem_title">(.*?)</h2>', t, re.S | re.I).group(1)).strip()
    lim = re.search(r'<div class="problem_limits">(.*?)</div>', t, re.S | re.I)
    frag = (f"<p>{lim.group(1)}</p>" if lim else "") + block(t, r'<div id="problem_text"', "div") or block(t, r'<DIV ID="problem_text"', "DIV")
    save_html("timus", num, url, title, frag)

def uoj(pid):
    url = f"https://uoj.ac/problem/{pid}"
    t = get(url)
    title = f"#{pid}. " + H.unescape(re.search(r'<title>(.*?) - ', t).group(1)).strip()
    frag = block(t, r'<article class="uoj-article') or block(t, r'<div class="uoj-article', "div")
    save_html("uoj", pid, url, title, frag)


def loj(pid):
    """LOJ API getProblem: statement sections (Markdown with $TeX$), samples and limits; raw answer kept as statement.json."""
    q = {"displayId": int(pid), "localizedContentsOfLocale": "zh_CN", "samples": True, "judgeInfo": True}
    d = json.loads(get("https://api.loj.ac/api/problem/getProblem", json.dumps(q).encode(), {"Content-Type": "application/json"}))
    out = REPO / "statements" / "loj" / pid; out.mkdir(parents=True, exist_ok=True)
    (out / "statement.json").write_text(json.dumps(d, ensure_ascii=False, indent=1))
    lc, ji = d["localizedContentsOfLocale"], d.get("judgeInfo") or {}
    md = [f"<!-- source: https://loj.ac/p/{pid} -->", "", f"# #{pid}. {lc['title']}", "",
          f"- Time limit: {ji.get('timeLimit')} ms", f"- Memory limit: {ji.get('memoryLimit')} MiB", ""]
    for s in lc["contentSections"]:
        md += [f"## {s['sectionTitle']}", ""]
        if s["type"] == "Text":
            md += [s["text"], ""]
        else:
            smp = d["samples"][s["sampleId"]]
            md += ["Input:", "```", smp["inputData"].rstrip(), "```", "Output:", "```", smp["outputData"].rstrip(), "```", s.get("text", ""), ""]
    (out / "statement.md").write_text("\n".join(md) + "\n")
    print(f"statements/loj/{pid}: {lc['title']}")


def aoj(pid):
    """Old AOJ description page (server-rendered, TeX in $...$). The time and memory limits on that page are filled in
    by JavaScript from the AOJ API, which is often unreachable, so they are missing here."""
    url = f"https://judge.u-aizu.ac.jp/onlinejudge/description.jsp?id={pid}&lang=en"
    t = get(url)
    frag = block(t, r'<div class="description"')
    frag = re.sub(r'<div class="dat".*$', "", frag, flags=re.S)
    frag = re.sub(r'<h1 class="title"[^>]*></h1>|<span class="text-red3">.*?</span></span>', "", frag, flags=re.S)
    title = re.search(r"<H1>(.*?)</H1>", frag, re.S | re.I)
    save_html("aoj", pid, f"https://onlinejudge.u-aizu.ac.jp/problems/{pid}",
              f"{pid}: " + (H.unescape(title.group(1)).strip() if title else pid), frag)


def hackerrank(slug):
    """HackerRank REST API: problem_statement is Markdown with $TeX$ (body_html only has MathJax SVG), kept as is."""
    url = f"https://www.hackerrank.com/challenges/{slug}/problem"
    m = json.loads(get(f"https://www.hackerrank.com/rest/contests/master/challenges/{slug}"))["model"]
    out = REPO / "statements" / "hackerrank" / slug; out.mkdir(parents=True, exist_ok=True)
    (out / "statement.html").write_text(f"<!-- source: {url} -->\n{m['body_html']}\n")
    md = [f"<!-- source: {url} -->", "", f"# {m['name']}", "", m['problem_statement'].strip(), ""]
    for head, key in (("Input", "input_format"), ("Constraints", "constraints"), ("Output", "output_format")):
        if (m.get(key) or "").strip():
            md += [f"## {head}", "", m[key].strip(), ""]
    # samples and their explanation exist only in body_html (challenge_sample_* / challenge_explanation divs)
    html = m["body_html"]
    for cls, head in (("challenge_sample_input", "Sample Input"), ("challenge_sample_output", "Sample Output")):
        for k, blk in enumerate(re.findall(rf"<div class='{cls}'>.*?<pre>(.*?)</pre>", html, re.S), 1):
            text = H.unescape(re.sub(r"<[^>]+>", "", blk)).strip("\n")
            md += [f"## {head}" + (f" {k}" if k > 1 else ""), "", "```", text, "```", ""]
    (out / "statement.md").write_text("\n".join(md))
    print(f"statements/hackerrank/{slug}: {m['name']}")


def codechef(pid, contest="PRACTICE"):
    """CodeChef API: the problem components are Markdown with $TeX$; raw answer kept as statement.json."""
    url = f"https://www.codechef.com/problems/{pid}"
    d = json.loads(get(f"https://www.codechef.com/api/contests/{contest}/problems/{pid}"))
    pc = d["problemComponents"]
    md = [f"<!-- source: {url} -->", "", f"# {pid} - {d['problem_name']}", "", pc["statement"].strip(), "",
          "### Input", "", pc["inputFormat"].strip(), "", "### Output", "", pc["outputFormat"].strip(), "",
          "### Constraints", "", pc["constraints"].strip(), ""]
    if pc.get("subtasks"):
        md += ["### Subtasks", "", pc["subtasks"].strip(), ""]
    for k, s in enumerate(pc.get("sampleTestCases") or [], 1):
        md += [f"### Sample {k}", "", "Input:", "```", s["input"].strip(), "```", "Output:", "```", s["output"].strip(), "```",
               (s.get("explanation") or "").strip(), ""]
    md += ["### Problem info", "", f"- Time limit: {d.get('max_timelimit')} s", f"- Contest: {d.get('intended_contest_code')}"]
    out = REPO / "statements" / "codechef" / pid; out.mkdir(parents=True, exist_ok=True)
    (out / "statement.json").write_text(json.dumps(d, ensure_ascii=False, indent=1))
    (out / "statement.md").write_text("\n".join(md) + "\n")
    print(f"statements/codechef/{pid}: {d['problem_name']}")

def leetcode(slug):
    url = f"https://leetcode.com/problems/{slug}/"
    q = {"query": "query q($s:String!){question(titleSlug:$s){questionFrontendId title content}}", "variables": {"s": slug}}
    d = json.loads(get("https://leetcode.com/graphql", json.dumps(q).encode(), {"Content-Type": "application/json", "Referer": url}))["data"]["question"]
    save_html("leetcode", slug, url, f"{d['questionFrontendId']}. {d['title']}", d["content"])

if __name__ == "__main__":
    for arg in sys.argv[1:]:
        j, pid = arg.split(":", 1)
        try: globals()[j](pid)
        except Exception as e: print(f"ERR {arg}: {type(e).__name__} {e}")
        time.sleep(1)
