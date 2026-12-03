// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import { unified } from '@astrojs/markdown-remark';
import svelte from '@astrojs/svelte';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

/**
 * Vietnamese labels for sidebar groups; the sidebar itself lives in src/sidebar.json (English labels). Its "Learn"
 * group is generated from topic front matter by scripts/build_sidebar.py; the other groups are edited by hand.
 * @type {Record<string, string>}
 */
const SIDEBAR_VI = {
	Learn: 'Học',
	'Further (Level 4)': 'Đọc thêm (Level 4)',
	Foundations: 'Nền tảng',
	'Data Structures': 'Cấu trúc dữ liệu',
	Graphs: 'Đồ thị',
	'Dynamic Programming': 'Quy hoạch động',
	Math: 'Toán',
	Combinatorics: 'Tổ hợp',
	Strings: 'Xâu',
	Geometry: 'Hình học',
	Greedy: 'Tham lam',
	Advanced: 'Nâng cao',
	Practice: 'Luyện tập',
	'Build Kit': 'Bộ công cụ',
	Cheatsheets: 'Bảng tóm tắt',
	Workflows: 'Quy trình',
	Explore: 'Khám phá',
};

/**
 * Adds `translations.vi` to group labels; page links get their label from the (translated) page title.
 * @param {any[]} items
 * @returns {any[]}
 */
function localizeSidebar(items) {
	return items.map((/** @type {any} */ item) => {
		const out = { ...item };
		if (item.items) out.items = localizeSidebar(item.items);
		if (item.items && SIDEBAR_VI[item.label]) out.translations = { vi: SIDEBAR_VI[item.label] };
		if (item.slug !== undefined && item.label) delete out.label;
		return out;
	});
}

/**
 * Pages that were removed or moved: old route -> new route (no base, no slashes; '' = homepage).
 * Each pair gets a redirect for English and for the Vietnamese locale, so old links keep working.
 * @type {Record<string, string>}
 */
const MOVED_PAGES = {
	'docs/route-map': 'docs/start-here',
	'practice/ladders/data-structures/segment-tree/dynamicrangesumqueries': 'practice/ladders/data-structures/fenwick-tree/dynamicrangesumqueries',
	'docs/deep-topic-taxonomy': '',
	'topics/advanced/contest-engineering': 'notebook/contest-engineering',
	'practice/ladders/graphs/tree-dp': 'practice/ladders/dp/tree-dp',
	'practice/ladders/geometry/right-triangles': 'practice/ladders/geometry/counting-geometry',
	'practice/ladders/foundations/complexity-and-invariants': 'practice/ladders/foundations/reasoning',
	'docs/topic-maps/foundations/complexity-and-invariants': 'docs/topic-maps/foundations/reasoning',
	'docs/topic-maps/graphs/tree-dp': 'docs/topic-maps/dp/tree-dp',
	'docs/topic-maps/geometry/right-triangles': 'docs/topic-maps/geometry/counting-geometry',
	'docs/topic-maps/math/fft': 'docs/topic-maps/math/fft-ntt',
	'practice/ladders/math/fft': 'practice/ladders/math/fft-ntt',
	// Problem notes filed under the topic whose technique they actually need.
	'practice/ladders/math/fft/convolution': 'practice/ladders/math/fft-ntt/convolution',
	'practice/ladders/math/fft/post2': 'practice/ladders/math/fft-ntt/post2',
	'practice/ladders/data-structures/dsu/c11xu': 'practice/ladders/advanced/matroid-intersection/c11xu',
	'practice/ladders/data-structures/treap-implicit/salaryqueries': 'practice/ladders/data-structures/balanced-bsts/salaryqueries',
	'practice/ladders/dp/sliding-window/slidingwindowminimum': 'practice/ladders/data-structures/monotonic-stack-queue/slidingwindowminimum',
	'practice/ladders/graphs/tree-dp/vostrip': 'practice/ladders/dp/tree-dp/vostrip',
	'practice/ladders/data-structures/heaps-and-ordered-sets/concerttickets': 'practice/ladders/foundations/stl/concerttickets',
	'practice/ladders/foundations/complexity-and-invariants/increasingarray': 'practice/ladders/foundations/reasoning/increasingarray',
	'practice/ladders/geometry/right-triangles/pravo': 'practice/ladders/geometry/counting-geometry/pravo',
	'practice/ladders/advanced/algorithm-engineering/minimumeuclideandistance': 'practice/ladders/geometry/nearest-pair/minimumeuclideandistance',
	'practice/ladders/graphs/flow/reactorcooling': 'practice/ladders/graphs/flow-lower-bounds/reactorcooling',
	'practice/ladders/graphs/matching/qbflower': 'practice/ladders/graphs/general-matching/qbflower',
	'practice/ladders/graphs/trees/vmwtree': 'practice/ladders/graphs/hld/vmwtree',
	'practice/ladders/graphs/flow/mincost': 'practice/ladders/graphs/min-cost-flow/mincost',
	// The Sliding Window And Window DP ladder was merged into the Two Pointers ladder; TFIELD moved with it.
	'practice/ladders/dp/sliding-window': 'practice/ladders/foundations/two-pointers',
	'docs/topic-maps/dp/sliding-window': 'docs/topic-maps/foundations/two-pointers',
	'practice/ladders/dp/sliding-window/tfield': 'practice/ladders/foundations/two-pointers/tfield',
};

/**
 * @param {Record<string, string>} moved
 * @returns {Record<string, string>}
 */
function localeRedirects(moved) {
	/** @type {Record<string, string>} */
	const out = {};
	const base = '/competitive-programming-cpp/';
	for (const [from, to] of Object.entries(moved))
		for (const locale of ['', 'vi/']) out[`/${locale}${from}/`] = `${base}${locale}${to ? `${to}/` : ''}`;
	return out;
}

export default defineConfig({
	site: 'https://mtuann.github.io',
	base: '/competitive-programming-cpp',
	trailingSlash: 'always',
	redirects: {
		// Old MkDocs URLs that now live elsewhere (scripts/migrate_to_astro.py ROOT_PAGES).
		'/docs/project-readme/': '/competitive-programming-cpp/project-readme/',
		// Retired or moved pages (EN and VI), see localeRedirects() below.
		...localeRedirects(MOVED_PAGES),
	},
	markdown: {
		// Starlight and remark-math need the unified (remark/rehype) processor.
		processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
	},
	vite: {
		// templates/ and solutions/ live outside web/; pages import them as raw text.
		server: { fs: { allow: [repoRoot] } },
	},
	integrations: [
		starlight({
			title: 'CP C++',
			description: 'Algorithms, C++ templates, and competitive programming practice, in English and Vietnamese.',
			defaultLocale: 'root',
			locales: {
				root: { label: 'English', lang: 'en' },
				vi: { label: 'Tiếng Việt', lang: 'vi' },
			},
			social: [
				{ icon: 'github', label: 'GitHub', href: 'https://github.com/mtuann/competitive-programming-cpp' },
			],
			editLink: { baseUrl: 'https://github.com/mtuann/competitive-programming-cpp/edit/main/web/' },
			lastUpdated: true,
			plugins: [starlightLinksValidator({ errorOnRelativeLinks: false, errorOnFallbackPages: false })],
			customCss: ['katex/dist/katex.min.css', './src/styles/theme.css'],
			components: {
				PageTitle: './src/components/overrides/PageTitle.astro',
				Footer: './src/components/overrides/Footer.astro',
			},
			head: [
				{
					tag: 'link',
					attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
				},
				{
					tag: 'link',
					attrs: {
						rel: 'stylesheet',
						href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap',
					},
				},
			],
			sidebar: localizeSidebar(JSON.parse(readFileSync(new URL('./src/sidebar.json', import.meta.url), 'utf8'))),
		}),
		svelte(),
	],
});
