"""Download the pictures a saved statement.html shows but the folder does not have yet (img-<k>.<ext>, the names html2md
writes), for judges that can be read directly (no Cloudflare): Kattis, AtCoder, CSES, HDU, POJ, Timus, LeetCode, UOJ, ...
The src is resolved against the folder's source URL. Only image bytes are written (checked by their magic number).

Usage: python3 -I scripts/statement_cache/fetch_images.py statements/<judge>/<id> [...]   (or --missing: every folder
       whose statement.md links a picture file that is not there)
Then describe each picture in images.json (README "PDF-only statements and pictures") and run html2md.
"""
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import html2md  # noqa: E402

MAGIC = (b"\x89PNG", b"\xff\xd8\xff", b"GIF8", b"RIFF", b"<svg", b"<?xml")


def fetch(folder):
    folder = pathlib.Path(folder).resolve()
    src_html = folder / "statement.html"
    if not src_html.exists():
        return f"{folder.name}: no statement.html"
    raw = src_html.read_text()
    m = re.match(r"<!-- source: (\S+) -->", raw)
    base = m.group(1) if m else ""
    c = html2md.Conv({})
    c.feed(raw)
    c.close()
    got = []
    for name, src in c.img_src.items():
        if (folder / name).exists() or not src or src.startswith("data:"):
            continue
        url = urllib.parse.urljoin(base, src)
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (statement cache)"})
        try:
            data = urllib.request.urlopen(req, timeout=30).read()
        except Exception as e:  # noqa: BLE001
            got.append(f"{name}: FAILED {url} ({e})")
            continue
        if not data.lstrip()[:5].startswith(MAGIC) and not data[:4] in (b"\x89PNG", b"GIF8"):
            got.append(f"{name}: not an image ({url})")
            continue
        (folder / name).write_bytes(data)
        got.append(f"{name}: {len(data)} bytes")
        time.sleep(0.5)
    return f"{folder.parent.name}/{folder.name}: " + ("; ".join(got) or "nothing missing")


def missing():
    for md in sorted((html2md.REPO / "statements").glob("*/*/statement.md")):
        names = re.findall(r"\]\((img-[^)\s]+)\)", md.read_text())
        if any(not (md.parent / n).exists() for n in names):
            yield md.parent


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        print(__doc__)
        sys.exit(0)
    for f in (missing() if args == ["--missing"] else args):
        print(fetch(f))
