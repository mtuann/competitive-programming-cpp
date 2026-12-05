/**
 * Rehype plugin, run after rehype-katex: keeps the punctuation that follows an inline formula on the formula's line.
 * Without it a narrow screen can break between `$...$` and the period after it, so a line starts with ". Put".
 * The formula and the punctuation (.,;:!?)]… and their CJK/full-width forms) are wrapped in <span class="cp-nowrap">,
 * which theme.css sets to white-space: nowrap. Display math (.katex-display) is left alone. (Survey P3-2, 2026-12-05.)
 */
const PUNCT = /^[.,;:!?)\]…»”’]+/;

const isInlineKatex = (node) =>
	node?.type === 'element' &&
	Array.isArray(node.properties?.className) &&
	node.properties.className.includes('katex') &&
	!node.properties.className.includes('katex-display');

export function wrapKatexPunctuation(tree) {
	const walk = (node) => {
		if (!Array.isArray(node.children)) return;
		const out = [];
		for (let i = 0; i < node.children.length; i++) {
			const child = node.children[i];
			const next = node.children[i + 1];
			const m = isInlineKatex(child) && next?.type === 'text' ? PUNCT.exec(next.value) : null;
			if (m) {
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
