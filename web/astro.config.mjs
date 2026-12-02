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
 * Vietnamese labels for sidebar groups; the sidebar itself lives in src/sidebar.json (English labels, edited by hand).
 * @type {Record<string, string>}
 */
const SIDEBAR_VI = {
	Routes: 'Lộ trình',
	Learn: 'Học',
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
	Ladders: 'Lộ trình luyện tập',
	'Mixed Rounds': 'Vòng đấu tổng hợp',
	'Contest Playbooks': 'Cẩm nang thi đấu',
	'Build Kit': 'Bộ công cụ',
	Explore: 'Khám phá',
	Contributing: 'Đóng góp',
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

export default defineConfig({
	site: 'https://mtuann.github.io',
	base: '/competitive-programming-cpp',
	trailingSlash: 'always',
	// Old MkDocs URLs that now live elsewhere (scripts/migrate_to_astro.py ROOT_PAGES).
	redirects: {
		'/docs/project-readme/': '/competitive-programming-cpp/project-readme/',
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
