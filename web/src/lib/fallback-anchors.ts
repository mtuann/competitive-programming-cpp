import fs from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';

/**
 * Anchors on Vietnamese fallback pages.
 *
 * A page with no VI translation is served at /vi/... with its English body. Its links go to the VI twin of each target,
 * whose headings have Vietnamese slugs, so an English `#hash` misses. A VI page is a translation with the same heading
 * structure, so the hash is mapped by heading index: the n-th EN heading slug becomes the n-th VI heading slug.
 * A link is left alone when the hash already exists on the VI page, is not an EN heading, or the heading counts differ.
 */

const DOCS = path.resolve(process.cwd(), 'src/content/docs');
const headingCache = new Map<string, string[] | null>();

/** The source file of a docs route ('vi/topics/x' -> .../vi/topics/x.mdx), or null. */
function sourceFor(route: string): string | null {
	for (const rel of [`${route}.mdx`, `${route}.md`, `${route}/index.mdx`, `${route}/index.md`]) {
		const file = path.join(DOCS, rel);
		if (fs.existsSync(file)) return file;
	}
	return null;
}

/** Heading slugs (h2-h6, in order) of a docs route, slugged like Starlight (github-slugger over the heading text). */
export function headingSlugs(route: string): string[] | null {
	if (headingCache.has(route)) return headingCache.get(route)!;
	const file = sourceFor(route);
	let slugs: string[] | null = null;
	if (file) {
		const body = fs.readFileSync(file, 'utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
		const slugger = new GithubSlugger();
		slugs = [];
		let fence = false;
		for (const line of body.split('\n')) {
			if (/^\s*(```|~~~)/.test(line)) fence = !fence;
			if (fence) continue;
			const m = /^(#{2,6})\s+(.*?)\s*#*\s*$/.exec(line);
			if (!m) continue;
			// Code spans keep their text as is; elsewhere drop link targets, math dollars and emphasis markers
			// (an underscore inside a word, as in Min_25, is text, not emphasis).
			const text = m[2]
				.split(/(`[^`]*`)/)
				.map((part, k) =>
					k % 2
						? part.slice(1, -1)
						: part
								.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
								.replace(/[*$]/g, '')
								.replace(/(^|\W)_+|_+(?=\W|$)/g, '$1'),
				)
				.join('');
			slugs.push(slugger.slug(text));
		}
	}
	headingCache.set(route, slugs);
	return slugs;
}

/** The VI slug for an EN heading slug on `viRoute` ('vi/...'), or null when it cannot be mapped or needs no mapping. */
function mapAnchor(viRoute: string, anchor: string): string | null {
	const vi = headingSlugs(viRoute);
	if (!vi || vi.includes(anchor)) return null;
	const en = headingSlugs(viRoute.slice(3));
	if (!en) return null;
	const i = en.indexOf(anchor);
	if (i < 0) return null;
	if (en.length !== vi.length) {
		console.warn(`[fallback-anchors] ${viRoute}#${anchor}: EN has ${en.length} headings, VI has ${vi.length}; link left as is`);
		return null;
	}
	return vi[i];
}

/**
 * Rewrites, in the rendered HTML of a VI fallback page at `pageUrl` (a pathname with the site base), every href to a
 * /vi/ docs page whose #hash is an EN heading slug missing there, to the VI slug at the same heading index.
 */
export function rewriteFallbackAnchors(html: string, pageUrl: string, base: string): string {
	const basePath = base.endsWith('/') ? base : `${base}/`;
	return html.replace(/\bhref="([^"#]*)#([^"]+)"/g, (all, target: string, hash: string) => {
		if (/^[a-z]+:/i.test(target)) return all;
		const pathname = new URL(target || pageUrl, `http://x${pageUrl}`).pathname;
		if (!pathname.startsWith(basePath)) return all;
		const route = decodeURIComponent(pathname.slice(basePath.length)).replace(/\/$/, '');
		if (!route.startsWith('vi/')) return all;
		let anchor: string;
		try {
			anchor = decodeURIComponent(hash);
		} catch {
			return all;
		}
		const slug = mapAnchor(route, anchor);
		return slug ? `href="${target}#${slug}"` : all;
	});
}
