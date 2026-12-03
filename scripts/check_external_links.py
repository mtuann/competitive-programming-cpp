#!/usr/bin/env python3
"""Check the external links of the built site and write a markdown report.

Reads every HTML page of a built site (default web/dist, after `cd web && npm run build`), collects the
external http(s) links of its <a href> tags, dedupes them (the URL fragment is dropped) and checks each one
politely:

- HEAD first, GET (reading at most a few KB) when HEAD is refused or fails;
- a global concurrency limit (--workers) and one request at a time per host with a pause between them
  (--host-delay), so no site sees more than about one request per second from us;
- a timeout per request and retries with backoff for timeouts, 5xx and 429;
- the generic User-Agent `Mozilla/5.0 (compatible; cp-archive-builder/1.0)`;
- a skip list (SKIP_HOSTS) for hosts that block scripted requests, so they never count as broken.

Each link ends up in one class:

  ok         2xx/3xx after redirects
  broken     404 or 410, or a DNS name that does not exist: the only class that fails the check
  blocked    401, 403, 429, 451, 999 and the like: the site refuses bots, not a dead link
  transient  5xx, timeouts, connection resets, TLS errors: try again next week
  skipped    host in SKIP_HOSTS (not requested at all)

The report lists every broken link with the pages that use it, then the blocked and transient ones.
The exit status is 1 only with --fail-on-broken and at least one broken link.

Usage:
    python3 scripts/check_external_links.py [--dist web/dist] [--report link-report.md]
        [--sample N] [--workers 8] [--host-delay 1.0] [--timeout 15] [--fail-on-broken]
"""
from __future__ import annotations

import argparse
import concurrent.futures as cf
import errno
import html
import random
import re
import socket
import ssl
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
USER_AGENT = "Mozilla/5.0 (compatible; cp-archive-builder/1.0)"
SITE_BASE = "/competitive-programming-cpp"

# Hosts that are not requested (exact host names; subdomains are not included, e.g. ioi.contest.codeforces.com
# answers scripts normally and is checked). Every one of these answered 403 to every scripted HEAD and GET in the
# full run of 2026-12-03, a nonexistent problem included, so a request tells nothing and only costs the site:
SKIP_HOSTS = {
    "codeforces.com": "403 to every scripted request, dead pages too (Cloudflare)",
    "www.codeforces.com": "403 to every scripted request, dead pages too (Cloudflare)",
    "oj.vnoi.info": "403 to every scripted request (Cloudflare challenge)",
    "wiki.vnoi.info": "403 to every scripted request (Cloudflare challenge)",
    "vnoi.info": "403 to every scripted request (Cloudflare challenge)",
    "www.spoj.com": "403 to every scripted request (Cloudflare challenge)",
    "vn.spoj.com": "403 to every scripted request (Cloudflare challenge)",
    # Our own site: internal links are checked at build time by starlight-links-validator.
    "mtuann.github.io": "this site; internal links are checked at build time",
    # Placeholder hosts used in examples, never real links.
    "localhost": "example host",
    "127.0.0.1": "example host",
    "example.com": "example host",
}

# Hosts seen to refuse scripts on some links only (2026-12-03): requested, a refusal counts as "blocked" (every
# host gets that treatment; this list only annotates the report).
KNOWN_BOT_WALLS = {
    "doi.org": "403 for scripts on some publishers' redirects",
    "dl.acm.org": "403 for scripts",
    "www.sciencedirect.com": "403 for scripts",
}

# Links into this repository on GitHub (Starlight's "Edit page" links, template and solution links): checked
# against the checked-out tree instead of asking GitHub ~1800 times.
OWN_REPO = "https://github.com/mtuann/competitive-programming-cpp/"

HARD_STATUSES = {404, 410}
BLOCK_STATUSES = {401, 403, 406, 429, 451, 999}
RETRY_STATUSES = {429, 500, 502, 503, 504, 520, 521, 522, 523, 524}
HEAD_FALLBACK_STATUSES = {400, 403, 404, 405, 406, 429, 500, 501, 502, 503}


# Astro writes attributes with double quotes; a regex is ~10x faster than html.parser on ~370 MB of pages.
A_HREF_RE = re.compile(r"""<a\b[^>]*?\bhref\s*=\s*["'](https?://[^"'\s>]+)["']""", re.I)


def page_label(dist: Path, file: Path) -> str:
    rel = file.relative_to(dist).as_posix()
    if rel.endswith("index.html"):
        rel = rel[: -len("index.html")]
    return f"{SITE_BASE}/{rel}"


def normalize(url: str) -> str | None:
    url = html.unescape(url)
    try:
        parts = urllib.parse.urlsplit(url)
    except ValueError:
        return None
    if parts.scheme not in ("http", "https") or not parts.hostname:
        return None
    netloc = parts.netloc.lower()
    path = urllib.parse.quote(parts.path or "/", safe="/%:@!$&'()*+,;=~-._")
    query = urllib.parse.quote(parts.query, safe="=&%:@!$'()*+,;/?~-._")
    return urllib.parse.urlunsplit((parts.scheme, netloc, path, query, ""))


def collect(dist: Path) -> dict[str, set[str]]:
    """url -> set of site pages that link to it."""
    uses: dict[str, set[str]] = defaultdict(set)
    for file in sorted(dist.rglob("*.html")):
        text = file.read_text(encoding="utf-8", errors="replace")
        label = page_label(dist, file)
        for raw in A_HREF_RE.findall(text):
            url = normalize(raw)
            if url:
                uses[url].add(label)
    return uses


def host_of(url: str) -> str:
    return (urllib.parse.urlsplit(url).hostname or "").lower()


def skip_reason(host: str) -> str | None:
    return SKIP_HOSTS.get(host)


class RedirectHandler(urllib.request.HTTPRedirectHandler):
    max_redirections = 10


SSL_CTX = ssl.create_default_context()
OPENER = urllib.request.build_opener(RedirectHandler(), urllib.request.HTTPSHandler(context=SSL_CTX))


def request_once(url: str, method: str, timeout: float) -> tuple[str, int | None, str]:
    """Returns (kind, status, detail); kind is 'status' or one of 'dns', 'transient'."""
    req = urllib.request.Request(
        url,
        method=method,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en",
        },
    )
    try:
        with OPENER.open(req, timeout=timeout) as resp:
            if method == "GET":
                resp.read(4096)
            return "status", resp.status, ""
    except urllib.error.HTTPError as e:
        return "status", e.code, e.reason if isinstance(e.reason, str) else ""
    except urllib.error.URLError as e:
        reason = e.reason
        if isinstance(reason, socket.gaierror):
            # EAI_NONAME: the name does not exist; EAI_AGAIN and others are resolver hiccups.
            if reason.errno in (socket.EAI_NONAME, getattr(socket, "EAI_NODATA", -999)):
                return "dns", None, f"DNS: {reason.strerror}"
            return "transient", None, f"DNS: {reason}"
        return "transient", None, str(reason)[:120]
    except (TimeoutError, socket.timeout):
        return "transient", None, "timeout"
    except (ConnectionError, ssl.SSLError, OSError) as e:
        if getattr(e, "errno", None) == errno.ECONNREFUSED:
            return "transient", None, "connection refused"
        return "transient", None, f"{type(e).__name__}: {str(e)[:100]}"
    except Exception as e:  # http.client oddities (BadStatusLine, IncompleteRead, ...)
        return "transient", None, f"{type(e).__name__}: {str(e)[:100]}"


class HostGate:
    """One request at a time per host, at least `delay` seconds apart."""

    def __init__(self, delay: float) -> None:
        self.delay = delay
        self.locks: dict[str, threading.Lock] = defaultdict(threading.Lock)
        self.last: dict[str, float] = {}
        self.meta = threading.Lock()

    def wait(self, host: str) -> threading.Lock:
        with self.meta:
            lock = self.locks[host]
        lock.acquire()
        gap = time.monotonic() - self.last.get(host, 0.0)
        if gap < self.delay:
            time.sleep(self.delay - gap)
        return lock

    def done(self, host: str, lock: threading.Lock) -> None:
        self.last[host] = time.monotonic()
        lock.release()


def check(url: str, gate: HostGate, timeout: float, retries: int) -> tuple[str, str]:
    host = host_of(url)
    detail = ""
    for attempt in range(retries + 1):
        if attempt:
            time.sleep(2.0 * attempt + random.random())
        lock = gate.wait(host)
        try:
            kind, status, detail = request_once(url, "HEAD", timeout)
            if kind != "status" or status in HEAD_FALLBACK_STATUSES:
                # Many servers refuse or mishandle HEAD; ask again with GET before judging.
                kind2, status2, detail2 = request_once(url, "GET", timeout)
                if kind2 == "status" or kind == "transient":
                    kind, status, detail = kind2, status2, detail2
        finally:
            gate.done(host, lock)
        if kind == "dns":
            # Retry once in case the resolver hiccuped; two NXDOMAIN answers are a dead host.
            if attempt >= 1:
                return "broken", detail
            continue
        if kind == "transient":
            continue
        assert status is not None
        if 200 <= status < 400:
            return "ok", str(status)
        if status in HARD_STATUSES:
            return "broken", f"HTTP {status}"
        if status in RETRY_STATUSES:
            detail = f"HTTP {status}"
            continue
        if status in BLOCK_STATUSES:
            return "blocked", f"HTTP {status}"
        return "transient", f"HTTP {status}"
    if detail.startswith("HTTP 429"):
        return "blocked", detail
    return "transient", detail or "gave up"


def check_own_repo(url: str) -> tuple[str, str]:
    """github.com/<owner>/<repo>/(blob|tree|edit)/<branch>/<path>: does <path> exist in the checkout?"""
    rest = urllib.parse.unquote(url[len(OWN_REPO):].split("?")[0]).strip("/")
    parts = rest.split("/")
    if len(parts) < 3 or parts[0] not in ("blob", "tree", "edit", "raw"):
        return "ok", "repository page"
    path = "/".join(parts[2:])
    if (ROOT / path).exists():
        return "ok", "exists in checkout"
    return "broken", "missing in repository checkout"


def write_report(path: Path | None, uses: dict[str, set[str]], results: dict[str, tuple[str, str]],
                 skipped: dict[str, str], elapsed: float, sampled: bool) -> str:
    by_class: dict[str, list[str]] = defaultdict(list)
    for url, (cls, _) in results.items():
        by_class[cls].append(url)
    lines = ["# External Link Check", ""]
    total_checked = len(results)
    lines.append(
        f"{len(uses)} distinct external links: {total_checked} checked{' (a sample)' if sampled else ''}, "
        f"{len(skipped)} skipped; {elapsed:.0f} s. Links into this repository are checked against the checkout."
    )
    lines.append("")
    lines.append("| Class | Links |")
    lines.append("|---|---|")
    for cls in ("broken", "blocked", "transient", "ok"):
        lines.append(f"| {cls} | {len(by_class.get(cls, []))} |")
    lines.append(f"| skipped | {len(skipped)} |")
    lines.append("")

    def pages(url: str) -> str:
        ps = sorted(uses[url])
        shown = ", ".join(f"`{p}`" for p in ps[:5])
        return shown + (f" and {len(ps) - 5} more" if len(ps) > 5 else "")

    lines.append("## Broken (404, 410, unknown host)")
    lines.append("")
    if by_class.get("broken"):
        lines.append("| Link | Result | Used on |")
        lines.append("|---|---|---|")
        for url in sorted(by_class["broken"]):
            lines.append(f"| <{url}> | {results[url][1]} | {pages(url)} |")
    else:
        lines.append("None.")
    lines.append("")
    for cls, title in (("blocked", "Blocked (the site refuses scripts; check by hand if in doubt)"),
                       ("transient", "Transient (timeouts, 5xx, connection errors; retried next run)")):
        items = sorted(by_class.get(cls, []))
        lines.append(f"## {title}")
        lines.append("")
        if not items:
            lines.append("None.")
            lines.append("")
            continue
        lines.append("<details><summary>" + f"{len(items)} links" + "</summary>")
        lines.append("")
        lines.append("| Link | Result | Used on |")
        lines.append("|---|---|---|")
        for url in items:
            note = KNOWN_BOT_WALLS.get(host_of(url))
            res = results[url][1].replace("|", "/") + (f" ({note})" if note else "")
            lines.append(f"| <{url}> | {res} | {pages(url)} |")
        lines.append("")
        lines.append("</details>")
        lines.append("")
    if skipped:
        hosts: dict[str, int] = defaultdict(int)
        for url in skipped:
            hosts[host_of(url)] += 1
        lines.append("## Skipped hosts")
        lines.append("")
        lines.append("| Host | Links | Why |")
        lines.append("|---|---|---|")
        for h, n in sorted(hosts.items(), key=lambda kv: -kv[1]):
            lines.append(f"| {h} | {n} | {skip_reason(h)} |")
        lines.append("")
    text = "\n".join(lines)
    if path:
        path.write_text(text, encoding="utf-8")
    return text


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--dist", type=Path, default=ROOT / "web" / "dist", help="built site (default web/dist)")
    ap.add_argument("--report", type=Path, default=None, help="write the markdown report here")
    ap.add_argument("--sample", type=int, default=0, help="check only N random links (local testing)")
    ap.add_argument("--seed", type=int, default=0, help="random seed for --sample")
    ap.add_argument("--workers", type=int, default=8, help="requests in flight at once (default 8)")
    ap.add_argument("--host-delay", type=float, default=1.0, help="seconds between requests to one host")
    ap.add_argument("--timeout", type=float, default=15.0, help="seconds per request")
    ap.add_argument("--retries", type=int, default=2, help="retries for transient failures")
    ap.add_argument("--fail-on-broken", action="store_true", help="exit 1 if a link is broken (404/410/DNS)")
    args = ap.parse_args()

    if not args.dist.is_dir():
        print(f"error: {args.dist} not found; run `cd web && npm run build` first", file=sys.stderr)
        return 2
    uses = collect(args.dist)
    skipped = {u: r for u in uses if (r := skip_reason(host_of(u)))}
    results: dict[str, tuple[str, str]] = {}
    for u in uses:
        if u.startswith(OWN_REPO):
            results[u] = check_own_repo(u)
    todo = sorted(u for u in uses if u not in skipped and u not in results)
    sampled = False
    if args.sample and args.sample < len(todo):
        random.Random(args.seed).shuffle(todo)
        todo = sorted(todo[: args.sample])
        sampled = True
    # Interleave hosts so the workers are not all waiting on one host's gate.
    by_host: dict[str, list[str]] = defaultdict(list)
    for u in todo:
        by_host[host_of(u)].append(u)
    order: list[str] = []
    queues = sorted(by_host.values(), key=len, reverse=True)
    while queues:
        order.extend(q.pop() for q in queues)
        queues = [q for q in queues if q]

    print(f"{len(uses)} distinct links, {len(skipped)} skipped, checking {len(order)} "
          f"on {len(by_host)} hosts", file=sys.stderr)
    gate = HostGate(args.host_delay)
    start = time.monotonic()
    with cf.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {pool.submit(check, u, gate, args.timeout, args.retries): u for u in order}
        for i, fut in enumerate(cf.as_completed(futures), 1):
            url = futures[fut]
            results[url] = fut.result()
            if results[url][0] == "broken":
                print(f"BROKEN {url} ({results[url][1]})", file=sys.stderr)
            if i % 200 == 0:
                print(f"  {i}/{len(order)} done", file=sys.stderr)
    elapsed = time.monotonic() - start
    text = write_report(args.report, uses, results, skipped, elapsed, sampled)
    if not args.report:
        print(text)
    broken = sum(1 for c, _ in results.values() if c == "broken")
    print(f"done in {elapsed:.0f} s: {broken} broken", file=sys.stderr)
    return 1 if (broken and args.fail_on_broken) else 0


if __name__ == "__main__":
    sys.exit(main())
