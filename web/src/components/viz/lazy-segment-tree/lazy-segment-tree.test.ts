import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { EXAMPLE_OPS, EXAMPLE_VALUES, extractStruct, lineOf, messages, parseOps, run, type Op } from './lazy-segment-tree';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/data-structures/segment-tree-lazy-range-add-sum.cpp', import.meta.url)),
	'utf8',
);
const code = extractStruct(template);

function rng(seed: number) {
	let s = seed;
	return (m: number) => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s % m;
	};
}

describe('lazy segment tree visualizer model', () => {
	it('code panel lines come from the real template', () => {
		const add = lineOf(code, 'void range_add(int v');
		const sum = lineOf(code, 'long long range_sum(int v');
		expect(add).toBeGreaterThan(0);
		expect(sum).toBeGreaterThan(0);
		for (const needle of ['if (r <= lx || rx <= l)', 'apply(v, rx - lx, delta)', 'pull(v);']) expect(lineOf(code, needle, add), needle).toBeGreaterThan(add);
		for (const needle of ['return 0;', 'return sum[v];', 'return range_sum(v * 2']) expect(lineOf(code, needle, sum), needle).toBeGreaterThan(sum);
		for (const needle of ['void range_add(int l', 'long long range_sum(int l', 'void push(int v', 'apply(v * 2, mx - lx, lazy[v])'])
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
	});

	it('matches a brute force on random operation sequences', () => {
		const rand = rng(7);
		for (let trial = 0; trial < 300; trial++) {
			const n = 1 + rand(12);
			const values = Array.from({ length: n }, () => rand(19) - 9);
			const ops: Op[] = Array.from({ length: 3 }, () => {
				const l = rand(n);
				const r = l + 1 + rand(n - l);
				return rand(2) ? { kind: 'add', l, r, delta: rand(11) - 5 } : { kind: 'sum', l, r };
			});
			const brute = [...values];
			const steps = collect(run(values, ops, code));
			// the final step of each sum op carries its answer
			const sumDone = steps.filter((s) => s.msg === 'sum.done');
			let k = 0;
			for (const op of ops) {
				if (op.kind === 'add') for (let i = op.l; i < op.r; i++) brute[i] += op.delta;
				else {
					const want = brute.slice(op.l, op.r).reduce((a, b) => a + b, 0);
					expect(sumDone[k++].state.result).toBe(want);
				}
			}
			const last = steps.at(-1)!.state;
			expect(last.a).toEqual(brute);
			expect(last.sum[1]).toBe(brute.reduce((a, b) => a + b, 0));
		}
	});

	it('parses and validates operations', () => {
		expect(parseOps(EXAMPLE_OPS, 8)).toEqual([
			{ kind: 'add', l: 2, r: 6, delta: 3 },
			{ kind: 'sum', l: 3, r: 5 },
		]);
		expect(parseOps('add 3 3 1', 8)).toBeNull();
		expect(parseOps('sum 0 9', 8)).toBeNull();
		expect(parseOps('mul 0 2 2', 8)).toBeNull();
		expect(parseOps('', 8)).toBeNull();
		expect(parseOps('sum 0 1; sum 0 1; sum 0 1; sum 0 1', 8)).toBeNull();
	});

	it('default example shows a push and stays within step bounds', () => {
		const steps = collect(run(EXAMPLE_VALUES, parseOps(EXAMPLE_OPS, 8)!, code));
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		expect(steps.some((s) => s.msg === 'push')).toBe(true);
		expect(steps.at(-1)!.state.result).toBe(1 + 3 + 5 + 3);
	});

	it('every step message exists in both languages', () => {
		const keys = new Set<string>();
		for (const s of collect(run(EXAMPLE_VALUES, parseOps('add 2 6 3; sum 3 5; add 0 1 2', 8)!, code))) keys.add(s.msg);
		for (const s of collect(run([1, 2, 3], parseOps('add 0 3 1; sum 0 2', 3)!, code))) keys.add(s.msg);
		for (const s of collect(run(EXAMPLE_VALUES, parseOps('add 2 6 3; sum 3 5; add 0 1 2', 8)!, code))) {
			const known = { ...s.vars, ...s.args };
			for (const lang of ['en', 'vi'] as const)
				for (const [, name] of messages[lang][s.msg].matchAll(/\{(\w+)\}/g)) expect(known, `${s.msg}: {${name}}`).toHaveProperty(name);
		}
		for (const key of keys) {
			expect(messages.en[key], key).toBeTruthy();
			expect(messages.vi[key], key).toBeTruthy();
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});
