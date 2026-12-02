import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { buildBit, extractStruct, lineOf, lowbit, messages, pointAdd, prefixQuery } from './fenwick';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/data-structures/fenwick-point-prefix.cpp', import.meta.url)),
	'utf8',
);
const code = extractStruct(template);

function bruteBit(values: number[]) {
	const n = values.length;
	const bit = Array<number>(n + 1).fill(0);
	for (let i = 1; i <= n; i++) for (let j = i - lowbit(i) + 1; j <= i; j++) bit[i] += values[j - 1];
	return bit;
}

function randomValues(seed: number, size: number) {
	let s = seed;
	return Array.from({ length: size }, () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return (s % 19) - 9;
	});
}

describe('fenwick visualizer model', () => {
	it('code panel lines come from the real template', () => {
		for (const needle of ['long long result = 0', 'idx -= idx & -idx', 'result += bit[idx]', 'return result', 'void add(', 'idx += idx & -idx', 'bit[idx] += delta']) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('buildBit matches the block definition', () => {
		for (let size = 1; size <= 16; size++) {
			const values = randomValues(size, size);
			expect(buildBit(values)).toEqual(bruteBit(values));
		}
	});

	it('prefix query ends with the true prefix sum and touches popcount(r) blocks', () => {
		for (let size = 1; size <= 16; size++) {
			const values = randomValues(size * 7, size);
			for (let r = 1; r <= size; r++) {
				const steps = collect(prefixQuery(values, r, code));
				const final = steps.at(-1)!.state;
				const expected = values.slice(0, r).reduce((a, b) => a + b, 0);
				expect(final.result).toBe(expected);
				expect(final.path.length).toBe(r.toString(2).split('1').length - 1);
			}
		}
	});

	it('point update leaves bit equal to a rebuilt tree', () => {
		for (let size = 1; size <= 16; size++) {
			const values = randomValues(size * 13, size);
			for (let i = 1; i <= size; i++) {
				const final = collect(pointAdd(values, i, 5, code)).at(-1)!.state;
				const updated = [...values];
				updated[i - 1] += 5;
				expect(final.bit).toEqual(buildBit(updated));
				expect(final.a.slice(1)).toEqual(updated);
			}
		}
	});

	it('every step message exists in both languages', () => {
		const keys = new Set<string>();
		for (const s of collect(prefixQuery([1, 2, 3, 4, 5], 5, code))) keys.add(s.msg);
		for (const s of collect(pointAdd([1, 2, 3, 4, 5], 5, 1, code))) keys.add(s.msg);
		for (const s of collect(pointAdd([1, 2, 3, 4, 5, 6], 3, 1, code))) keys.add(s.msg);
		for (const key of keys) {
			expect(messages.en[key], key).toBeTruthy();
			expect(messages.vi[key], key).toBeTruthy();
		}
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});
});
