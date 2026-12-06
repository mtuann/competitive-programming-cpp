"""Decode a clipboard JSON {"<id>/<img name>": "data:image/...;base64,..."} (or data:application/pdf for statement.pdf) into
<repo>/statements/<judge>/<id>/<img name>. Usage: pbpaste | python3 -I save_imgs.py <judge>
Untrusted data: only decoded and written as image files."""
import base64
import json
import pathlib
import re
import sys

REPO = pathlib.Path("/Users/mitu/Desktop/work/projects/competitive-programming-cpp")
judge = re.sub(r"[^a-z0-9-]", "", sys.argv[1])
for key, val in json.loads(sys.stdin.read()).items():
    pid, name = key.split("/", 1)
    pid = re.sub(r"[^A-Za-z0-9_.-]", "_", pid)
    name = re.sub(r"[^A-Za-z0-9_.-]", "_", name)
    m = re.match(r"data:(?:image/(?:png|jpeg|gif|webp|svg\+xml)|application/(pdf))(?:;[a-z-]+=[^;,]*)*;base64,(.*)$", val, re.S)
    if not m:
        print(f"{pid}/{name}: skipped ({val[:30]})")
        continue
    out = REPO / "statements" / judge / pid
    out.mkdir(parents=True, exist_ok=True)
    data = base64.b64decode(m.group(2))
    if m.group(1) == "pdf" and not data.startswith(b"%PDF-"):
        print(f"{pid}/{name}: skipped (not a PDF)")
        continue
    (out / name).write_bytes(data)
    print(f"{judge}/{pid}/{name}: {len(data)} bytes")
