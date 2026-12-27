/**
 * Rehype plugin, run after rehype-katex: keeps the punctuation that follows an inline formula on the formula's line.
 * Without it a narrow screen can break between `$...$` and the period after it, so a line starts with ". Put".
 * The formula and the punctuation (.,;:!?)]… and their CJK/full-width forms) are wrapped in <span class="cp-nowrap">,
 * which theme.css sets to white-space: nowrap; inside the formula breaking is allowed again except in its last .base
 * part, which gets a <span class="cp-keep">. So a long formula still wraps on a phone and the punctuation stays glued. Display math (.katex-display) is left alone. (Survey P3-2, 2026-12-05.)
 */
const PUNCT = /^[.,;:!?)\]…»”’]+/;

const isInlineKatex = (node) =>
	node?.type === 'element' &&
	Array.isArray(node.properties?.className) &&
	node.properties.className.includes('katex') &&
	!node.properties.className.includes('katex-display');

/** Wrap the last .base of the formula's visible half (.katex-html) in <span class="cp-keep">. */
function keepLastBase(node) {
	const has = (n, cls) => n?.type === 'element' && Array.isArray(n.properties?.className) && n.properties.className.includes(cls);
	const html = node.children?.find((c) => has(c, 'katex-html'));
	const i = html ? html.children.findLastIndex((c) => has(c, 'base')) : -1;
	if (i >= 0) html.children[i] = { type: 'element', tagName: 'span', properties: { className: ['cp-keep'] }, children: [html.children[i]] };
}

export function wrapKatexPunctuation(tree) {
	const walk = (node) => {
		if (!Array.isArray(node.children)) return;
		const out = [];
		for (let i = 0; i < node.children.length; i++) {
			const child = node.children[i];
			const next = node.children[i + 1];
			const m = isInlineKatex(child) && next?.type === 'text' ? PUNCT.exec(next.value) : null;
			if (m) {
				keepLastBase(child);
				out.push({
					type: 'element',
					tagName: 'span',
					properties: { className: ['cp-nowrap'] },
					children: [child, { type: 'text', value: m[0] }],
				});
				const rest = next.value.slice(m[0].length);
				if (rest) out.push({ ...next, value: rest });
				i++; // the text node was consumed
			} else {
				walk(child);
				out.push(child);
			}
		}
		node.children = out;
	};
	walk(tree);
}

export default function rehypeKatexNowrap() {
	return (tree) => wrapKatexPunctuation(tree);
}
