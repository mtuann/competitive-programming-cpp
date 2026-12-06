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
