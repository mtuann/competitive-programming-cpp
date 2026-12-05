#!/usr/bin/env node
/**
 * Printable handouts: prints the pages listed in data/handouts.json to PDF from a built site (web/dist), with the
 * site's print stylesheet (web/src/styles/print.css).
 *
 *   cd web && npm run build && cd ..
 *   node scripts/build_handouts.mjs                      # every page and locale in data/handouts.json
 *   node scripts/build_handouts.mjs --only prefix-sums --lang vi
 *
 * Options: --dist <dir> (default web/dist), --out <dir> (default build/handouts, git-ignored), --config <file>,
 * --only <text> (slugs containing it), --lang en|vi, --chromium <executable>,
 * --origin <url> (print from a running server, e.g. http://localhost:4321 of `astro dev` / `astro preview`, instead of
 * serving --dist).
 *
 * Needs playwright-core (or playwright), which is not a dependency of the site: install it anywhere it resolves from
 * (the repo root, web/, or the folder in $PLAYWRIGHT_MODULES), e.g. `npm install --no-save --prefix .handouts playwright-core`
 * and `PLAYWRIGHT_MODULES=.handouts/node_modules`. The browser is the one playwright installed
 * (`npx playwright-core install chromium-headless-shell`); otherwise give --chromium or $CHROMIUM_PATH, or the newest
 * chrome-headless-shell / chromium in the ms-playwright cache is used.
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = '/competitive-programming-cpp/';
const SITE = `https://mtuann.github.io${BASE}`;

function parseArgs(argv) {
	const args = { dist: join(ROOT, 'web/dist'), out: join(ROOT, 'build/handouts'), config: join(ROOT, 'data/handouts.json') };
	for (let i = 0; i < argv.length; i++) {
		const key = argv[i].replace(/^--/, '');
		if (!['dist', 'out', 'config', 'only', 'lang', 'chromium', 'origin'].includes(key) || i + 1 >= argv.length) {
			console.error(`unknown or incomplete option: ${argv[i]}`);
			process.exit(2);
		}
		args[key] = argv[++i];
	}
	return args;
}

/** playwright-core (or playwright) from the repo root, web/, $PLAYWRIGHT_MODULES or the current folder. */
async function loadPlaywright() {
	const bases = [process.env.PLAYWRIGHT_MODULES && resolve(process.env.PLAYWRIGHT_MODULES, '..'), process.cwd(), ROOT, join(ROOT, 'web')].filter(Boolean);
	for (const base of bases)
		for (const name of ['playwright-core', 'playwright']) {
			try {
				const path = createRequire(join(base, 'noop.js')).resolve(name);
				const mod = await import(pathToFileURL(path).href);
				return mod.chromium ? mod : mod.default; // CommonJS: the API is the default export
			} catch {
				/* try the next one */
			}
		}
	console.error('playwright-core not found. Install it, e.g.: npm install --no-save --prefix .handouts playwright-core\n' + 'then run with PLAYWRIGHT_MODULES=.handouts/node_modules');
	process.exit(2);
}

/** The newest headless shell (or chromium) in the ms-playwright cache, for a playwright-core that wants another build. */
function cachedChromium() {
	const caches = [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright'), process.env.PLAYWRIGHT_BROWSERS_PATH].filter(
		(d) => d && existsSync(d),
	);
	const found = [];
	for (const cache of caches)
		for (const dir of readdirSync(cache)) {
			const m = /^(chromium_headless_shell|chromium)-(\d+)$/.exec(dir);
			if (!m) continue;
			for (const exe of [
				'chrome-headless-shell-mac-arm64/chrome-headless-shell',
				'chrome-headless-shell-mac-x64/chrome-headless-shell',
				'chrome-headless-shell-linux64/chrome-headless-shell',
				'chrome-linux/headless_shell',
				'chrome-linux64/chrome',
				'chrome-linux/chrome',
			]) {
				const path = join(cache, dir, exe);
				if (existsSync(path)) found.push({ path, rev: Number(m[2]), shell: m[1] !== 'chromium' });
			}
		}
	found.sort((a, b) => Number(b.shell) - Number(a.shell) || b.rev - a.rev);
	return found[0]?.path;
}

const MIME = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.mjs': 'text/javascript; charset=utf-8',
	'.json': 'application/json',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.webp': 'image/webp',
	'.gif': 'image/gif',
	'.ico': 'image/x-icon',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2',
	'.ttf': 'font/ttf',
	'.txt': 'text/plain; charset=utf-8',
	'.xml': 'application/xml',
};

/** A static server for the built site under its base path; resolves to its origin. */
function serve(dist) {
	const server = createServer((req, res) => {
		const url = new URL(req.url ?? '/', 'http://localhost');
		let rel;
		try {
			rel = decodeURIComponent(url.pathname);
		} catch {
			rel = url.pathname;
		}
		if (!rel.startsWith(BASE)) {
			res.writeHead(302, { location: BASE });
			return res.end();
		}
		let file = normalize(join(dist, rel.slice(BASE.length)));
		if (!file.startsWith(dist + sep) && file !== dist) {
			res.writeHead(403);
			return res.end();
		}
		if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
		const status = existsSync(file) ? 200 : 404;
		if (status === 404) file = join(dist, '404.html');
		if (!existsSync(file)) {
			res.writeHead(404);
			return res.end();
		}
		res.writeHead(status, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
		createReadStream(file).pipe(res);
	});
	return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ server, origin: `http://127.0.0.1:${server.address().port}` })));
}

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function main() {
	const args = parseArgs(process.argv.slice(2));
	const dist = resolve(args.dist);
	if (!args.origin && !existsSync(join(dist, 'index.html'))) {
		console.error(`${dist} has no built site: run \`npm run build\` in web/ first.`);
		process.exit(2);
	}
	const config = JSON.parse(readFileSync(args.config, 'utf8'));
	const defaults = { langs: ['en'], format: 'A4', solutions: false, ...config.defaults };
	const jobs = [];
	for (const entry of config.pages) {
		const page = { ...defaults, ...entry };
		if (args.only && !page.slug.includes(args.only)) continue;
		for (const lang of page.langs) if (!args.lang || args.lang === lang) jobs.push({ ...page, lang });
	}
	if (!jobs.length) {
		console.error('no page matches');
		process.exit(2);
	}

	const { chromium } = await loadPlaywright();
	const executablePath = args.chromium ?? process.env.CHROMIUM_PATH;
	let browser;
	try {
		browser = await chromium.launch(executablePath ? { executablePath } : {});
	} catch (err) {
		const fallback = !executablePath && cachedChromium();
		if (!fallback) throw err;
		console.log(`using ${fallback}`);
		browser = await chromium.launch({ executablePath: fallback });
	}
	const { server, origin } = args.origin ? { server: null, origin: args.origin.replace(/\/$/, '') } : await serve(dist);
	const context = await browser.newContext({ colorScheme: 'light', viewport: { width: 1100, height: 1400 } });
	context.setDefaultTimeout(120_000); // big pages on a cold `astro dev` server
	// Printing never shows teacher notes, whatever this browser remembered.
	await context.addInitScript(() => {
		try {
			localStorage.removeItem('cp-teacher-mode');
		} catch {
			/* ignore */
		}
	});

	let failed = 0;
	const written = [];
	for (const job of jobs) {
		const route = `${job.lang === 'en' ? '' : `${job.lang}/`}${job.slug.replace(/^\/|\/$/g, '')}/`;
		const page = await context.newPage();
		const response = await page.goto(`${origin}${BASE}${route}`, { waitUntil: 'networkidle' });
		if (!response || response.status() !== 200) {
			const note = job.lang === 'en' ? 'FAILED' : 'skipped (no page)';
			if (job.lang === 'en') failed++;
			console.log(`${note}: ${route} (HTTP ${response?.status()})`);
			await page.close();
			continue;
		}
		await page.evaluate(async (solutions) => {
			await document.fonts.ready;
			// Hints and other collapsed blocks print open (print.css does it too, for browsers with ::details-content).
			// Solutions and self-check answers (.solution / .answer, from Hint.astro) open only in the teacher copy.
			for (const d of document.querySelectorAll('.sl-markdown-content details'))
				if (solutions || !d.matches('.solution, .answer')) d.open = true;
		}, job.solutions);
		const title = await page.title();
		const out = join(args.out, job.lang, `${job.slug.split('/').filter(Boolean).slice(1).join('--')}.pdf`);
		mkdirSync(dirname(out), { recursive: true });
		const footer = `<div style="width:100%;font:8px sans-serif;color:#666;padding:0 13mm;display:flex;justify-content:space-between"><span>${escapeHtml(`${SITE}${route}`)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
		await page.pdf({
			path: out,
			format: job.format,
			printBackground: true,
			displayHeaderFooter: true,
			headerTemplate: `<div style="width:100%;font:8px sans-serif;color:#666;padding:0 13mm">${escapeHtml(title)}</div>`,
			footerTemplate: footer,
			margin: { top: '14mm', bottom: '16mm', left: '13mm', right: '13mm' },
		});
		written.push(out);
		console.log(`wrote ${out.replace(`${ROOT}${sep}`, '')}`);
		await page.close();
	}
	await browser.close();
	server?.close();
	console.log(`${written.length} PDF(s) in ${args.out.replace(`${ROOT}${sep}`, '')}${failed ? `, ${failed} failed` : ''}`);
	if (failed) process.exit(1);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
