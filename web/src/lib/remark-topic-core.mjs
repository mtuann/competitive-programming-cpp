/**
 * Remark plugin for `<TopicCore topic="foundations/patterns/prefix-sums" />` (hot sheets, `## Code Core`).
 *
 * At build time the JSX node is replaced by the same-language topic page's **Core to know by heart:** code block
 * (VI **Đoạn code cần thuộc:**) and its **Limits ↔ complexity:** line (VI **Giới hạn ↔ độ phức tạp:**), parsed as
 * normal Markdown, so Expressive Code and KaTeX render them like any other content and the hot sheet never holds a copy.
 * Relative links inside them (`#how-far-it-scales`, `../binary-search/`) are rewritten to point at the topic page.
 *
 * A topic without a core block renders only its limits line; a topic with neither fails the build with a clear message.
 * The labels come from web/src/lib/page-structure.json (`labels.contest`). Tested in remark-topic-core.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMdx from 'remark-mdx';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { visit, SKIP } from 'unist-util-visit';
import pageStructure from './page-structure.json' with { type: 'json' };

const CONTEST = pageStructure.labels.contest;
/** Bold labels per language: [core block label, limits line label]. */
export const LABELS = {
	en: { core: `**${CONTEST.en[2]}:**`, limits: `**${CONTEST.en[4]}:**` },
	vi: { core: `**${CONTEST.vi[2]}:**`, limits: `**${CONTEST.vi[4]}:**` },
};

const DOCS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../content/docs');

/**
 * The Markdown of the core block (label line + fenced code) and of the limits paragraph of one topic page.
 * @param {string} source the topic .mdx file
 * @param {'en' | 'vi'} lang
 * @returns {{ core: string | null, limits: string | null }}
 */
export function extractTopicCore(source, lang) {
	const { core: coreLabel, limits: limitsLabel } = LABELS[lang];
	const lines = source.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n');
	let core = null;
	let limits = null;
	let fence = null; // the opening fence of the code block we are inside, if any
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const open = /^\s*(`{3,}|~{3,})/.exec(line);
		if (fence) {
			if (open && line.trim().startsWith(fence) && line.trim().slice(fence.length).trim() === '') fence = null;
			continue;
		}
		if (open) {
			fence = open[1];
			continue;
		}
		if (core === null && line.trim() === coreLabel) {
			let j = i + 1;
			while (j < lines.length && lines[j].trim() === '') j++;
			const start = /^(`{3,}|~{3,})/.exec(lines[j] ?? '');
			if (!start) continue;
			let k = j + 1;
			while (k < lines.length && !(lines[k].startsWith(start[1]) && lines[k].slice(start[1].length).trim() === '')) k++;
			core = `${coreLabel}\n\n${lines.slice(j, k + 1).join('\n')}`;
			i = k;
			continue;
		}
		if (limits === null && line.startsWith(limitsLabel)) {
			let k = i + 1;
			while (k < lines.length && lines[k].trim() !== '' && !/^\s*<\//.test(lines[k])) k++;
			limits = lines.slice(i, k).join('\n');
			i = k - 1;
		}
	}
	return { core, limits };
}

/**
 * Rewrites a link of the topic page so it works from the hot sheet: `#x` and relative paths are resolved against the
 * topic route, then made relative to the hot sheet route. Absolute URLs and site-absolute paths stay as they are.
 * @param {string} url
 * @param {string} topicRoute e.g. "topics/foundations/patterns/prefix-sums"
 * @param {string} pageRoute e.g. "notebook/prefix-sums-hot-sheet"
 */
export function rebaseLink(url, topicRoute, pageRoute) {
	if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('/')) return url;
	const from = `/${pageRoute}/`;
	const topicDir = `/${topicRoute}/`;
	if (url.startsWith('#')) return `${path.posix.relative(from, topicDir)}/${url}`;
	const [p, hash] = url.split('#');
	const target = path.posix.join(topicDir, p);
	let rel = path.posix.relative(from, target) || '.';
	if (p.endsWith('/') && !rel.endsWith('/')) rel += '/';
	return hash !== undefined ? `${rel}#${hash}` : rel;
}

/**
 * The mdast nodes that replace `<TopicCore topic=… />`.
 * @param {string} source topic .mdx text
 * @param {'en' | 'vi'} lang
 * @param {string} topic e.g. "foundations/patterns/prefix-sums"
 * @param {string} pageRoute route of the page that holds the component, without locale, e.g. "notebook/x-hot-sheet"
 * @param {string} [where] for error messages
 */
export function topicCoreNodes(source, lang, topic, pageRoute, where = '') {
	const { core, limits } = extractTopicCore(source, lang);
	if (core === null && limits === null)
		throw new Error(
			`<TopicCore topic="${topic}" />${where ? ` in ${where}` : ''}: the ${lang.toUpperCase()} topic page has neither a ` +
				`${LABELS[lang].core} code block nor a ${LABELS[lang].limits} line.`,
		);
	const md = [core, limits].filter((x) => x !== null).join('\n\n');
	const tree = unified().use(remarkParse).use(remarkMdx).use(remarkGfm).use(remarkMath).parse(md);
	const topicRoute = `topics/${topic}`;
	visit(tree, (node) => {
		delete node.position;
		if ((node.type === 'link' || node.type === 'definition') && typeof node.url === 'string')
			node.url = rebaseLink(node.url, topicRoute, pageRoute);
	});
	// remark-math's from-markdown leaves hName/hProperties data on math nodes, as in the host page.
	return tree.children;
}

/** Route of a docs file without locale and extension: ".../docs/vi/notebook/x.mdx" -> "notebook/x". */
function routeOf(file) {
	let rel = path.relative(DOCS_DIR, file).split(path.sep).join('/');
	rel = rel.replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '');
	return rel.replace(/^vi\//, '');
}

/** Topic source file for a topic id and language (`<id>.mdx` or `<id>/index.mdx`). */
function topicFile(topic, lang) {
	const dir = path.join(DOCS_DIR, lang === 'vi' ? 'vi' : '', 'topics');
	for (const f of [`${topic}.mdx`, `${topic}/index.mdx`, `${topic}.md`]) {
		const p = path.join(dir, f);
		if (fs.existsSync(p)) return p;
	}
	return null;
}

/** The remark plugin. */
export default function remarkTopicCore() {
	return (tree, file) => {
		const filePath = file.path ?? file.history?.[0];
		if (!filePath) return;
		visit(tree, (node, index, parent) => {
			if (node.type !== 'mdxJsxFlowElement' || node.name !== 'TopicCore' || !parent || index === undefined) return;
			const where = path.relative(DOCS_DIR, filePath);
			const attr = node.attributes.find((a) => a.type === 'mdxJsxAttribute' && a.name === 'topic');
			if (!attr || typeof attr.value !== 'string' || !attr.value)
				throw new Error(`<TopicCore /> in ${where}: needs a string attribute topic="area/…/leaf".`);
			const topic = attr.value.replace(/^\/+|\/+$/g, '').replace(/^topics\//, '');
			const lang = /^vi\//.test(path.relative(DOCS_DIR, filePath).split(path.sep).join('/')) ? 'vi' : 'en';
			const src = topicFile(topic, lang);
			if (!src) throw new Error(`<TopicCore topic="${topic}" /> in ${where}: no ${lang.toUpperCase()} topic page topics/${topic}.mdx.`);
			const nodes = topicCoreNodes(fs.readFileSync(src, 'utf8'), lang, topic, routeOf(filePath), where);
			parent.children.splice(index, 1, ...nodes);
			return [SKIP, index + nodes.length];
		});
	};
}
