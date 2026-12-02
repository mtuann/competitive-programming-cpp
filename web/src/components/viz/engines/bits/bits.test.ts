import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect } from '../../kit/types';
import { missingMessages } from '../../kit/stepper/code';
import { bitMark, lowbit, marksIn, popcount, toBinary } from './bits';
import {
	extractAdd,
	extractSos,
	extractSubmask,
	extractSumPrefix,
	lowbitMessages,
	lowbitWalk,
	SOS_EXAMPLE,
	sos,
	sosBrute,
	sosMessages,
	submaskMessages,
	submasks,
} from './demos';

const read = (file: string) => readFileSync(fileURLToPath(new URL(`../../../../../../templates/${file}`, import.meta.url)), 'utf8');
const SUBMASK = extractSubmask(read('foundations/bit-tricks.cpp'));
const FENWICK = read('data-structures/fenwick-point-prefix.cpp');
const QUERY = extractSumPrefix(FENWICK);
const ADD = extractAdd(FENWICK);
const SOS = extractSos(read('dp/sos-dp-zeta.cpp'));

describe('bits engine', () => {
	it('helpers', () => {
		expect(toBinary(11, 4)).toBe('1011');
		expect(toBinary(-13, 5)).toBe('10011');
		expect(popcount(13)).toBe(3);
		expect(lowbit(12)).toBe(4);
		expect(bitMark({ label: 'x', value: 5 }, 0)).toBe('visited');
		expect(bitMark({ label: 'x', value: 5, result: true }, 2)).toBe('done');
		expect(bitMark({ label: 'x', value: 5 }, 1, { 1: 'range' })).toBe('range');
		expect(bitMark({ label: 'x', value: 5, setMark: null }, 0)).toBeUndefined();
		expect(bitMark({ label: 'x', value: 5, bitMarks: { 0: null } }, 0)).toBeUndefined();
	});

	it('extracts short code panels from the templates', () => {
		expect(SUBMASK.split('\n').length).toBeLessThanOrEqual(8);
		expect(SUBMASK).toContain('for (u64 sub = mask;; sub = (sub - 1) & mask)');
		expect(QUERY.startsWith('long long sum_prefix')).toBe(true);
		expect(QUERY.split('\n').length).toBeLessThanOrEqual(8);
		expect(ADD).toContain('idx += idx & -idx');
		expect(SOS).toContain('f[mask] += f[mask ^ (1 << bit)];');
		expect(SOS).not.toContain('superset');
	});

	it('submask enumeration visits every submask exactly once, in decreasing order', () => {
		for (let mask = 0; mask < 32; mask++) {
			const steps = collect(submasks(mask, 5, SUBMASK));
			const seen = steps.filter((s) => s.msg === 'sm.visit').map((s) => Number(s.vars!.sub));
			const want = Array.from({ length: 32 }, (_, k) => 31 - k).filter((s) => (s & mask) === s);
			expect(seen).toEqual(want);
			expect(missingMessages(steps, submaskMessages)).toEqual([]);
		}
	});

	it('lowbit walk: query visits popcount(idx) cells, update climbs to > n', () => {
		for (let idx = 1; idx <= 31; idx++) {
			const q = collect(lowbitWalk(idx, 5, QUERY, 'query'));
			expect(q.at(-1)!.vars!.steps).toBe(popcount(idx));
			expect(q.at(-1)!.vars!.idx).toBe(0);
			const u = collect(lowbitWalk(idx, 5, ADD, 'update', 31));
			expect(Number(u.at(-1)!.vars!.idx)).toBeGreaterThan(31);
			expect(missingMessages([...q, ...u], lowbitMessages)).toEqual([]);
		}
	});

	it('SOS matches the brute-force subset sum', () => {
		let seed = 4;
		const r = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed % 10);
		for (let bits = 1; bits <= 4; bits++) {
			const vals = Array.from({ length: 1 << bits }, r);
			const steps = collect(sos(vals, bits, SOS));
			expect(steps.at(-1)!.state.rows.map((row) => row.cells![0])).toEqual(sosBrute(vals, bits));
			expect(missingMessages(steps, sosMessages)).toEqual([]);
		}
	});

	it('default examples have readable step counts and highlight real code', () => {
		for (const steps of [collect(submasks(11, 4, SUBMASK)), collect(lowbitWalk(13, 5, QUERY)), collect(sos(SOS_EXAMPLE, 3, SOS))]) {
			expect(steps.length).toBeGreaterThanOrEqual(8);
			expect(steps.length).toBeLessThanOrEqual(80);
			for (const s of steps) {
				expect(s.line).toBeGreaterThan(0);
				expect(marksIn(s.state).length).toBeLessThanOrEqual(5);
			}
		}
	});
});
