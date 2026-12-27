import { describe, expect, it } from 'vitest';
import { wrapKatexPunctuation } from './rehype-katex-nowrap.mjs';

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
});
