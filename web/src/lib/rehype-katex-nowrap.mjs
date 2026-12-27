/**
 * Rehype plugin, run after rehype-katex: keeps the punctuation that follows an inline formula on the formula's line.
 * Without it a narrow screen can break between `$...$` and the period after it, so a line starts with ". Put".
 * The formula and the punctuation (.,;:!?)]… and their CJK/full-width forms) are wrapped in <span class="cp-nowrap">,
 * which theme.css sets to white-space: nowrap; inside the formula breaking is allowed again except in its last .base
 * part, which gets a <span class="cp-keep">. So a long formula still wraps on a phone and the punctuation stays glued. Display math (.katex-display) is left alone. (Survey P3-2, 2026-12-05.)
 *
 * It also lets a long comma list wrap: KaTeX breaks an inline formula only after relations and binary operators, so
 * `$(1,3), (3,2), (1,1), \dots$` is one unbreakable box. splitLists cuts such a box after its commas (review U2, 2026-12-27).
 */
const PUNCT = /^[.,;:!?)\]…»”’]+/;

const isInlineKatex = (node) =>
	node?.type === 'element' &&
	Array.isArray(node.properties?.className) &&
	node.properties.className.includes('katex') &&
	!node.properties.className.includes('katex-display');

const hasClass = (n, cls) => n?.type === 'element' && Array.isArray(n.properties?.className) && n.properties.className.includes(cls);

/** The TeX source KaTeX keeps in <annotation>, or ''. */
function texOf(node) {
	if (node.tagName === 'annotation') return node.children.map((c) => c.value ?? '').join('');
	for (const c of node.children ?? []) {
		const tex = texOf(c);
		if (tex) return tex;
	}
	return '';
}

/** Shorter formulas fit on a phone line, so they stay whole. */
const LIST_MIN_TEX = 25;

/**
 * Cut every .base of a long inline formula after its commas, as KaTeX itself does after a relation: each piece is a
 * .base with a copy of the strut. Commas outside brackets are used when there are any ("(1,3), (3,2)" breaks between
 * the pairs), else the commas inside one pair of brackets ("A = (12345, 678, …)").
 */
export function splitLists(node) {
	const html = node.children?.find((c) => hasClass(c, 'katex-html'));
	if (!html || texOf(node).length < LIST_MIN_TEX) return;
	/** For each .base: its children with the bracket depth each one stands at. */
	let depth = 0;
	const bases = html.children.map((base) => {
		if (!hasClass(base, 'base')) return { base, at: [] };
		const at = base.children.map((c) => {
			if (hasClass(c, 'mclose')) depth--;
			const d = depth;
			if (hasClass(c, 'mopen')) depth++;
			return hasClass(c, 'mpunct') ? d : -1;
		});
		return { base, at };
	});
	const depths = bases.flatMap((b) => b.at).filter((d) => d >= 0);
	const cut = depths.includes(0) ? 0 : depths.includes(1) ? 1 : -1;
	if (cut < 0) return;
	html.children = bases.flatMap(({ base, at }) => {
		const strut = hasClass(base.children?.[0], 'strut') ? base.children[0] : undefined;
		const pieces = [[]];
		at.forEach((d, i) => {
			pieces.at(-1).push(base.children[i]);
			// The thin space after the comma stays on the comma's line.
			const spaceNext = hasClass(base.children[i + 1], 'mspace');
			const spaceAfterCut = hasClass(base.children[i], 'mspace') && at[i - 1] === cut;
			if ((d === cut && !spaceNext) || spaceAfterCut) pieces.push([]);
		});
		const full = pieces.filter((p) => p.length);
		if (full.length < 2) return [base];
		return full.map((children, i) => ({ ...base, children: i && strut ? [structuredClone(strut), ...children] : children }));
	});
}

/** Wrap the last .base of the formula's visible half (.katex-html) in <span class="cp-keep">. */
function keepLastBase(node) {
	const html = node.children?.find((c) => hasClass(c, 'katex-html'));
	const i = html ? html.children.findLastIndex((c) => hasClass(c, 'base')) : -1;
	if (i >= 0) html.children[i] = { type: 'element', tagName: 'span', properties: { className: ['cp-keep'] }, children: [html.children[i]] };
}

export function wrapKatexPunctuation(tree) {
	const walk = (node) => {
		if (!Array.isArray(node.children) || hasClass(node, 'katex-display')) return;
		const out = [];
		for (let i = 0; i < node.children.length; i++) {
			const child = node.children[i];
			const next = node.children[i + 1];
			if (isInlineKatex(child)) splitLists(child);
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
