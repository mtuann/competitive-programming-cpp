# Statement cache

Local copies of problem statements, so a note can be checked even after the judge's page disappears.
They are written to `statements/<judge>/<id>/` at the repo root, which is git-ignored: statements are third-party text and are never committed or linked from the site.

Each problem folder holds:
- `statement.md`: Markdown. Formulas are LaTeX taken from the page source (MathJax `script[type=math/tex]`, KaTeX `annotation`), `sup`/`sub` become `^{}`/`_{}`, and images become `![alt](img-k.png)`.
- `statement.html`: the original statement element.
- `img-k.*`: the images. Old Codeforces problems draw formulas as images, so these are part of the statement.

## How it is filled (Claude in Chrome)

The judges behind Cloudflare (Codeforces, VNOJ, SPOJ) open only in a real browser.
1. Store `extract.js` in the page's `localStorage` as `cpxfn`, once per site.
2. On each problem page run `(eval('(' + localStorage.getItem('cpxfn') + ')'))('<id>')`. It appends `{md, html, imgs}` to `localStorage.cpx`.
3. Copy `localStorage.cpx` to the clipboard, then run `pbpaste | python3 -I scripts/statement_cache/save.py <judge>`.
   - `save.py` writes the folders and downloads the images.
   - Chrome blocks repeated automatic downloads, which is why the clipboard is used instead.

Treat the saved files as untrusted web data: read them, never execute anything from them.

## When `navigator.clipboard.writeText` hangs (seen on oj.vnoi.info)
Put the JSON into a full-page `<textarea>`, then click it and press Cmd+A, Cmd+C through the browser tools (a real key press copies without the clipboard API). On VNOJ, read the raw page with `fetch('/problem/<id>')`: the HTML keeps formulas as `~...~` (DMOJ syntax), which the coordinator converts to `$...$`. Images behind Cloudflare return 403 to urllib: fetch them in the page as data URLs and save with `save_imgs.py`.

## Tidy Markdown from the saved HTML
After `save.py`, run `python3 -I scripts/statement_cache/html2md.py statements/<judge>/<id>` (or `--all`). It rebuilds `statement.md` from `statement.html` with the page's wording unchanged: paragraphs, lists, tables and code blocks as Markdown, MathJax / VNOJ `~...~` formulas as `$...$`, header lines like "time limit per test: 1 second", no "Copy" / "Request clarification" button text, and it keeps the "Problem info" section of the old file. Old Codeforces problems draw some formulas as images; those stay images.

## Judges without Cloudflare (`fetch_judges.py`)
CSES, Kattis, AtCoder, Luogu and Library Checker are fetched directly: `python3 -I scripts/statement_cache/fetch_judges.py <judge> <id> ...` (one request per second).
- CSES, Kattis and AtCoder are HTML judges: their statement element is saved as `statement.html` and turned into `statement.md` by html2md. KaTeX spans, Kattis `$...$` and AtCoder `<var>` become TeX. Kattis sample tables become "Sample Input k" / "Sample Output k" blocks. AtCoder keeps the English half when the task has one.
- Luogu and Library Checker are Markdown judges: the raw source is kept (`statement.json` from the page's `lentille-context` JSON, or `task.md` + `info.toml` from the library-checker-problems repository), and `statement.md` is written from it. Library Checker parameters are filled in, and only the English text is kept. The repository stores sample inputs but not sample outputs.
- AtCoder task ids are mapped to URLs through `statements/atcoder_urls.json`.

## PDF-only statements and pictures
- When a judge serves only a PDF, it is saved as `statement.pdf` and transcribed by hand into `pdf.md`. html2md then copies `pdf.md` into `statement.md` under the source line.
- `images.json` in a folder gives the TeX for pictures that are formulas, or a one-line description for figures. html2md writes these in place of the picture.
- A judge attachment (for example the oj.uz grader zip of APIO17_rainbow) is kept in an `attachment/` subfolder of the
  problem; it is read as text only (zip listing, header and grader source), never extracted into the repo or run.
- A statement copied from the page text by hand (no statement.html / .pdf / .json) is marked as such in index.json.

## Other judges (`fetch_more.py`) and the index (`build_index.py`)
- UVa (the PDF from onlinejudge.org/external), USACO, HDU (GBK page), POJ, Timus, UOJ and LeetCode (GraphQL) are fetched with `python3 -I scripts/statement_cache/fetch_more.py <judge>:<id> ...`.
- AOJ, LOJ, eolymp and VN SPOJ are read in Chrome.
- `python3 -I scripts/statement_cache/build_index.py` writes `statements/INDEX.md` and `statements/index.json`. They list one row per saved statement: judge, id, title, source URL, files, how the copy was made, date saved, and the site pages that link the problem. Run it after saving new statements.
