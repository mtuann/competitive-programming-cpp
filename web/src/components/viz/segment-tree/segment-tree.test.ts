import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format, type Step } from '../kit/types';
import {
	build,
	buildTree,
	EXAMPLE_QUERY,
	EXAMPLE_UPDATE,
	EXAMPLE_VALUES,
	extractStruct,
	lineOf,
	messages,
	nodeRange,
	padToPowerOfTwo,
	query,
	update,
	type SegTreeState,
} from './segment-tree';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/data-structures/segment-tree-iterative.cpp', import.meta.url)),
	'utf8',
);
const code = extractStruct(template);

function randomValues(seed: number, size: number) {
	let s = seed;
	return Array.from({ length: size }, () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return (s % 19) - 9;
	});
}

function allSteps(): Step<SegTreeState>[] {
	const out: Step<SegTreeState>[] = [];
	for (const size of [1, 2, 4, 8]) {
		const a = randomValues(size, size);
		out.push(...collect(build(a, code)));
		for (let l = 0; l <= size; l++) for (let r = l; r <= size; r++) out.push(...collect(query(a, l, r, code)));
		for (let p = 0; p < size; p++) out.push(...collect(update(a, p, 5, code)));
	}
	return out;
}

describe('segment tree visualizer model', () => {
	it('code panel lines come from the real template', () => {
		for (const needle of [
			'tree[n + i] = a[i]',
			'tree[i] = tree[i << 1]',
			'void set_value(',
			'tree[pos] = value',
			'tree[pos] = tree[pos << 1]',
			'for (pos >>= 1',
			'long long result = 0',
			'for (l += n, r += n',
			'if (l & 1)',
			'result += tree[l++]',
			'if (r & 1)',
			'result += tree[--r]',
			'return result',
		]) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('padding and node ranges match the iterative layout', () => {
		expect(padToPowerOfTwo([1, 2, 3])).toEqual([1, 2, 3, 0]);
		expect(padToPowerOfTwo([1, 2])).toEqual([1, 2]);
		for (const n of [1, 2, 4, 8, 16]) {
			const a = randomValues(n * 3, n);
			const tree = buildTree(a);
			for (let i = 1; i < 2 * n; i++) {
				const [lo, hi] = nodeRange(i, n);
				expect(tree[i]).toBe(a.slice(lo, hi).reduce((x, y) => x + y, 0));
			}
		}
	});

	it('query result equals brute force and taken nodes tile the range exactly', () => {
		for (const n of [1, 2, 4, 8, 16]) {
			const a = randomValues(n * 11, n);
			for (let l = 0; l <= n; l++)
				for (let r = l; r <= n; r++) {
					const steps = collect(query(a, l, r, code));
					const final = steps.at(-1)!.state;
					expect(final.result).toBe(a.slice(l, r).reduce((x, y) => x + y, 0));
					const done = Object.entries(final.nodeMarks).filter(([, m]) => m === 'done').map(([k]) => Number(k));
					const cover = done.flatMap((v) => {
						const [lo, hi] = nodeRange(v, n);
						return Array.from({ length: hi - lo }, (_, k) => lo + k);
					});
					expect(cover.sort((x, y) => x - y)).toEqual(Array.from({ length: r - l }, (_, k) => l + k));
				}
		}
	});

	it('build and update leave the same tree as a rebuild', () => {
		for (const n of [1, 2, 4, 8, 16]) {
			const a = randomValues(n * 5, n);
			expect(collect(build(a, code)).at(-1)!.state.tree).toEqual(buildTree(a));
			for (let p = 0; p < n; p++) {
				const final = collect(update(a, p, 42, code)).at(-1)!.state;
				const b = [...a];
				b[p] = 42;
				expect(final.tree).toEqual(buildTree(b));
				expect(final.a).toEqual(b);
			}
		}
	});

	it('default examples are within bounds; messages exist and fully interpolate in both languages', () => {
		const [ql, qr] = EXAMPLE_QUERY;
		const q = collect(query(EXAMPLE_VALUES, ql, qr, code));
		expect(q.at(-1)!.state.result).toBe(25);
		for (const steps of [q, collect(update(EXAMPLE_VALUES, EXAMPLE_UPDATE.pos, EXAMPLE_UPDATE.value, code)), collect(build(EXAMPLE_VALUES, code))]) {
			expect(steps.length).toBeGreaterThanOrEqual(5);
			expect(steps.length).toBeLessThanOrEqual(80);
		}
		for (const s of allSteps()) {
			for (const lang of ['en', 'vi'] as const) {
				const t = messages[lang][s.msg];
				expect(t, s.msg).toBeTruthy();
				expect(format(t, { ...s.vars, ...s.args }), s.msg).not.toMatch(/\{\w+\}/);
			}
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});
