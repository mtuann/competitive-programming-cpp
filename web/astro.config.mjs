// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { unified } from '@astrojs/markdown-remark';
import svelte from '@astrojs/svelte';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
	site: 'https://mtuann.github.io',
	base: '/competitive-programming-cpp',
	trailingSlash: 'always',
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
			sidebar: [
				{
					label: 'Start',
					translations: { vi: 'Bắt đầu' },
					items: [{ slug: 'docs/start-here' }],
				},
				{
					label: 'Data Structures',
					translations: { vi: 'Cấu trúc dữ liệu' },
					items: [
						{ slug: 'topics/data-structures/fenwick-tree' },
						{ slug: 'topics/data-structures/segment-tree' },
					],
				},
			],
		}),
		svelte(),
	],
});
