import { describe, expect, it } from 'vitest';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import rehypeKatexNowrap, { wrapKatexPunctuation } from './rehype-katex-nowrap.mjs';

const katex = (cls = ['katex']) => ({ type: 'element', tagName: 'span', properties: { className: cls }, children: [] });
const p = (children: unknown[]) => ({ type: 'root', children: [{ type: 'element', tagName: 'p', properties: {}, children }] });

describe('rehype-katex-nowrap', () => {
	it('wraps an inline formula and the punctuation after it, keeps the rest of the text', () => {
		const tree: any = p([{ type: 'text', value: 'cost ' }, katex(), { type: 'text', value: '. Put' }]);
		wrapKatexPunctuation(tree);
		const kids = tree.children[0].children;
		expect(kids).toHaveLength(3);
		expect(kids[1].properties.className).toEqual(['cp-nowrap']);
		expect(kids[1].children[1].value).toBe('.');
		expect(kids[2].value).toBe(' Put');
	});
	it('keeps only the last part of a long formula together', () => {
		const el = (cls: string, children: unknown[] = []) => ({ type: 'element', tagName: 'span', properties: { className: [cls] }, children });
		const formula: any = { ...katex(), children: [el('katex-mathml'), el('katex-html', [el('base'), el('base')])] };
		wrapKatexPunctuation(p([formula, { type: 'text', value: '.' }]));
		expect(formula.children[1].children.map((k: any) => k.properties.className[0])).toEqual(['base', 'cp-keep']);
	});
	it('leaves display math and formulas followed by a space alone', () => {
		const tree: any = p([katex(['katex-display', 'katex']), { type: 'text', value: '.' }, katex(), { type: 'text', value: ' and' }]);
		wrapKatexPunctuation(tree);
		expect(tree.children[0].children.map((k: any) => k.properties?.className?.[0] ?? k.value)).toEqual(['katex-display', '.', 'katex', ' and']);
	});
	it('handles punctuation that consumes the whole text node', () => {
		const tree: any = p([katex(), { type: 'text', value: ')' }]);
		wrapKatexPunctuation(tree);
		expect(tree.children[0].children).toHaveLength(1);
	});
	it('lets a long comma list wrap after its commas, outside brackets first', () => {
		const render = (md: string) =>
			String(unified().use(remarkParse).use(remarkMath).use(remarkRehype).use(rehypeKatex).use(rehypeKatexNowrap).use(rehypeStringify).processSync(md));
		const bases = (md: string) => render(md).split('class="base"').length - 1;
		expect(bases('$(1,3), (3,2), (1,1), (4,5), (6,3)$')).toBe(5);
		expect(bases('$1, 1, 2, 5, 15, 52, 203, 877, 4140$')).toBe(9);
		expect(bases('$A = (12345, 678, 90123, \\dots)$')).toBe(5); // "A =" plus four pieces
		expect(bases('$f(a, b)$')).toBe(1); // short: stays whole
		expect(bases('$$\n(1,3), (3,2), (1,1), (4,5), (6,3)\n$$')).toBe(1); // display math is left alone
	});
});
