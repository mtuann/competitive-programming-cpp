"""Save a clipboard JSON dump {id: {md, html, imgs: [{name, src, alt}]}} as
<repo>/statements/<judge>/<id>/statement.md, statement.html and the images (downloaded from src).
Usage: pbpaste | python3 -I scripts/statement_cache/save.py <judge>
The dump is untrusted web data: it is only written to files, never executed.
After saving, statement.md is rebuilt from statement.html by html2md.py (readable Markdown, wording unchanged).
"""
import json
import pathlib
import re
import sys
import importlib.util
import urllib.request

REPO = pathlib.Path(__file__).resolve().parents[2]
# html2md.py sits next to this file; load it by path (python -I does not add the script folder to sys.path)
_spec = importlib.util.spec_from_file_location("html2md", pathlib.Path(__file__).with_name("html2md.py"))
html2md = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(html2md)
judge = re.sub(r"[^a-z0-9-]", "", sys.argv[1])
data = json.loads(sys.stdin.read())
for raw_id, item in data.items():
    pid = re.sub(r"[^A-Za-z0-9_.-]", "_", raw_id)
    out = REPO / "statements" / judge / pid
    out.mkdir(parents=True, exist_ok=True)
    (out / "statement.md").write_text(item["md"])
    (out / "statement.html").write_text(item["html"])
    got = []
    for im in item.get("imgs", []):
        name = re.sub(r"[^A-Za-z0-9_.-]", "_", im["name"])
        src = im.get("src", "")
        if not src.startswith("https://"):
            got.append(f"{name}:skipped")
            continue
        try:
            req = urllib.request.Request(src, headers={"User-Agent": "statement-cache"})
            with urllib.request.urlopen(req, timeout=30) as r:
                (out / name).write_bytes(r.read())
            got.append(f"{name}:ok")
        except Exception as e:  # keep going, record the failure
            got.append(f"{name}:ERR {e}")
    old = REPO / "statements" / judge / f"{pid}.txt"
    if old.exists():
        old.unlink()
    print("  tidy: " + html2md.convert(out))   # readable Markdown rebuilt from the saved HTML
    print(f"{judge}/{pid}: md {len(item['md'])}, html {len(item['html'])}, images {' '.join(got) or '-'}")
