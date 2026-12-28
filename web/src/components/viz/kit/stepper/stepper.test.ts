import { describe, expect, it } from 'vitest';
import { rangeLevels } from '../marks';
import { layoutTreeSized } from '../layout';
import { dedent, extractBlock, lineFinder, lineOf, lineTable } from './code';
import { fieldParts, parseIntList, partsToFields, type Field } from './demo';
import { decodeHash, encodeHash } from './hash';
import { randInt, seeded } from './rng';
import { pickStep } from './figure';
import { LEFTOVER } from './demo-contract';

const TEMPLATE = ['#include <x>', 'struct S {', '    void f() {', '        if (a) {', '        }', '    }', '};', 'int main() {', '    return 0;', '}'].join('\n');

describe('kit/stepper code helpers', () => {
	it('extractBlock by braces cuts one block and dedents it', () => {
		expect(extractBlock(TEMPLATE, 'void f()')).toBe('void f() {\n    if (a) {\n    }\n}');
		expect(extractBlock(TEMPLATE, 'struct S')).toBe(TEMPLATE.split('\n').slice(1, 7).join('\n'));
	});
	it('extractBlock between needles (end excluded unless inclusive)', () => {
		expect(extractBlock(TEMPLATE, 'void f()', '    }')).toBe('void f() {\n    if (a) {');
		expect(extractBlock(TEMPLATE, 'int main', 'return', true)).toBe('int main() {\n    return 0;');
	});
	it('extractBlock returns the template when a needle is missing', () => {
		expect(extractBlock(TEMPLATE, 'nope')).toBe(TEMPLATE);
		expect(extractBlock(TEMPLATE, 'int main', 'nope')).toBe(TEMPLATE);
	});
	it('lineOf, lineFinder, lineTable', () => {
		expect(lineOf(TEMPLATE, '}')).toBe(5);
		expect(lineOf(TEMPLATE, '}', 7)).toBe(7);
		expect(lineOf(TEMPLATE, 'zzz')).toBe(0);
		expect(() => lineFinder(TEMPLATE)('zzz')).toThrow();
		expect(lineTable(TEMPLATE, { main: 'int main', close: ['int main', '}'] })).toEqual({ main: 8, close: 10 });
		expect(dedent('  a\n    b')).toBe('a\n  b');
	});
});

describe('kit/stepper share hash', () => {
	it('one-string inputs round-trip (A1 / graph-algo format)', () => {
		const h = encodeHash('ga-bfs', '0-1 1-2|0', 4);
		expect(h).toBe('#ga-bfs=0-1%201-2%7C0~4');
		expect(decodeHash(h, 'ga-bfs')).toMatchObject({ input: '0-1 1-2|0', step: 4 });
		expect(decodeHash(h, 'ga-dfs')).toBeNull();
	});
	it('field parts round-trip (field-based demo format #id=f1~f2~step)', () => {
		const fields: Field[] = [{ key: 'a', label: { en: 'a', vi: 'a' } }, { key: 'k', label: { en: 'k', vi: 'k' } }];
		const raw = { a: '3 1 4', k: '2~' };
		const h = encodeHash('sliding-min', fieldParts(fields, raw), 9);
		expect(h).toBe('#sliding-min=3%201%204~2%7E~9');
		const got = decodeHash(h, 'sliding-min');
		expect(got?.step).toBe(9);
		expect(partsToFields(fields, got!.parts)).toEqual(raw);
		// links written before the merge (same format) still decode
		expect(partsToFields(fields, decodeHash('#sliding-min=3%201~2~0', 'sliding-min')!.parts)).toEqual({ a: '3 1', k: '2' });
		expect(partsToFields(fields, ['only one'])).toBeNull();
	});
	it('bad steps and bad encodings are tolerated', () => {
		expect(decodeHash('#k=x~abc', 'k')?.step).toBe(0);
		expect(decodeHash('#k=%E0~1', 'k')).toMatchObject({ input: '', parts: null, step: 1 });
		expect(decodeHash('#k=adj.77~3', 'k')).toMatchObject({ input: 'adj.77', step: 3 });
		expect(decodeHash('#k=adj.50%~1', 'k')).toMatchObject({ input: '', parts: null });
	});
});

describe('kit/stepper misc', () => {
	it('seeded rng is reproducible and in range', () => {
		const a = seeded(3);
		const b = seeded(3);
		for (let i = 0; i < 50; i++) {
			const x = a();
			expect(x).toBe(b());
			expect(x >= 0 && x < 1).toBe(true);
		}
		const r = seeded(1);
		for (let i = 0; i < 50; i++) expect([2, 3, 4]).toContain(randInt(r, 2, 4));
	});
	it('parseIntList error keys', () => {
		expect(parseIntList('1 2 x', { min: 0, max: 9, maxCount: 5 })).toEqual({ ok: false, error: 'integer' });
		expect(parseIntList('', { min: 0, max: 9, maxCount: 5 })).toEqual({ ok: false, error: 'empty' });
		expect(parseIntList('1 22', { min: 0, max: 9, maxCount: 5 })).toEqual({ ok: false, error: 'range' });
		expect(parseIntList('1, 2;3', { min: 0, max: 9, maxCount: 5 })).toEqual({ ok: true, value: [1, 2, 3] });
	});
	it('pickStep counts negatives from the end and clamps', () => {
		expect(pickStep([1, 2, 3], -1)).toBe(3);
		expect(pickStep([1, 2, 3], 9)).toBe(3);
		expect(pickStep([], 0)).toBeUndefined();
		expect(pickStep([1, 2, 3], 'last')).toBe(3);
		expect(pickStep([1, 2, 3], -2)).toBe(2);
		expect(pickStep([], 'last')).toBeUndefined();
	});
	it('LEFTOVER finds unfilled placeholders, also bracketed ones', () => {
		for (const t of ['x = {x}', 'z = {z[i]}', '{dp[i][j]}', '{a.len}', "{pi[k-1]}"]) expect(t).toMatch(LEFTOVER);
		for (const t of ['x = 3', 'set {1, 2}', 'range [l, r]', '{ }', 'O(n log n)']) expect(t).not.toMatch(LEFTOVER);
	});
	it('rangeLevels stacks overlapping brackets', () => {
		expect(rangeLevels([{ from: 0, to: 3 }, { from: 2, to: 5 }, { from: 4, to: 6 }, { from: 7, to: 7 }])).toEqual([0, 1, 0, 0]);
	});
	it('layoutTreeSized packs leaves by width and centers parents', () => {
		const pos = layoutTreeSized(
			[
				{ id: 'r', parent: null, w: 40 },
				{ id: 'a', parent: 'r', w: 100 },
				{ id: 'b', parent: 'r', w: 20 },
			],
			(n) => n.w,
			10,
		);
		expect(pos.get('a')).toEqual({ x: 50, depth: 1 });
		expect(pos.get('b')).toEqual({ x: 120, depth: 1 });
		expect(pos.get('r')).toEqual({ x: 85, depth: 0 });
	});
});
