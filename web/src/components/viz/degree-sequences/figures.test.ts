import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import * as F from './figures';
import { erdosGallaiRows, hhLines, hhSteps, isGraphicBrute, messages, parseDegrees, randomDegrees } from './havel-hakimi';

describe('degree-sequences figures', () => {
	it('code panel finds every line', () => {
		for (const [k, v] of Object.entries(hhLines)) expect(v, k).toBeGreaterThan(0);
	});

	it('worked example: numbers printed on the page', () => {
		const f = F.frames();
		expect([f.count, f.rounds]).toEqual([15, 4]);
		const st = F.run();
		expect(st[0].args).toMatchObject({ sum: 18, m: 9 });
		expect(st[f.firstPick].args).toMatchObject({ v: 1, k: 4 });
		expect(st[f.firstPick].state.pq.filter((p) => p.mark === 'candidate').map((p) => p.v + 1)).toEqual([4, 3, 2, 6]);
		expect(st[f.roundEnd(1)].state.rem).toEqual([0, 2, 2, 2, 2, 1, 1]);
		expect(st[f.roundEnd(1) + 1].args).toMatchObject({ v: 5, k: 2 });
		expect(st[f.roundEnd(2)].state.rem).toEqual([0, 2, 1, 1, 0, 1, 1]);
		expect(st[f.roundEnd(2) + 1].args).toMatchObject({ v: 2, k: 2 });
		expect(st[f.roundEnd(3)].state.rem).toEqual([0, 0, 1, 1, 0, 0, 0]);
		expect(st[f.roundEnd(3) + 1].args).toMatchObject({ v: 4, k: 1 });
		const fe = F.finalEdges();
		expect(fe.edges).toEqual(['1-4', '1-3', '1-2', '1-6', '5-4', '5-3', '2-7', '2-6', '4-3']);
		expect(fe.ok).toBe(true);
		expect(missingMessages(st, messages)).toEqual([]);
	});

	it('the sample, the counterexample and the guided exercise', () => {
		expect(F.finalEdges([1, 3, 2, 0, 2]).edges).toEqual(['2-5', '2-3', '2-1', '5-3']);
		expect(F.finalEdges([1, 1, 2, 2]).ok).toBe(true);
		const bad = F.run([1, 1, 2, 2], 'smallest');
		expect(bad.at(-1)!.msg).toBe('stuck');
		expect(F.finalEdges([1, 1, 2, 2], 'smallest').edges).toEqual(['4-1', '4-2']);
		expect(F.finalEdges([3, 3, 1, 1]).ok).toBe(false);
		expect(F.run([3, 3, 1, 1]).at(-1)!.args).toMatchObject({ v: 1, k: 2, have: 0 });
		expect(F.run([1, 1, 1]).at(-1)!.msg).toBe('odd');
		expect(F.finalEdges([4, 4, 4, 4, 4]).edges.length).toBe(10);
		expect(F.finalEdges([3, 3, 2, 0]).ok).toBe(false);
		expect(missingMessages(bad, messages)).toEqual([]);
	});

	it('Erdos-Gallai tables', () => {
		const a = erdosGallaiRows(F.EXAMPLE);
		expect(a.rows.map((r) => r.left)).toEqual([4, 7, 10, 13, 15, 17, 18]);
		expect(a.rows.map((r) => r.right)).toEqual([6, 11, 14, 17, 23, 31, 42]);
		const b = erdosGallaiRows([3, 3, 1, 1]);
		expect(b.rows.map((r) => r.ok)).toEqual([true, false, true, true]);
		expect([b.rows[1].left, b.rows[1].right]).toEqual([6, 4]);
		expect(Object.keys(F.egMatrix([3, 3, 1, 1], 'en').marks)).toEqual(['0,1', '1,1']);
	});

	it('random sequences: Havel-Hakimi, Erdos-Gallai and brute force agree; graphs are simple with the right degrees', () => {
		const rand = seeded(1697);
		for (let t = 0; t < 300; t += 1) {
			const d = randomDegrees(rand).slice(0, 6);
			const st = collect(hhSteps(d));
			expect(st.length).toBeLessThanOrEqual(80);
			const s = st.at(-1)!.state;
			const truth = isGraphicBrute(d);
			expect(s.ok).toBe(truth);
			const eg = erdosGallaiRows(d);
			expect(eg.even && eg.rows.every((r) => r.ok)).toBe(truth);
			if (truth) {
				const seen = new Set<string>();
				const deg = Array(d.length).fill(0);
				for (const [a, b] of s.edges) {
					expect(a).not.toBe(b);
					const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
					expect(seen.has(key)).toBe(false);
					seen.add(key);
					deg[a]++, deg[b]++;
				}
				expect(deg).toEqual(d);
			}
		}
	});

	it('input parsing', () => {
		expect(parseDegrees('4 3 3 1')).toEqual([4, 3, 3, 1]);
		expect(parseDegrees('')).toBeNull();
		expect(parseDegrees('1 2 x')).toBeNull();
		expect(parseDegrees('1 10')).toBeNull();
	});

	it('exchange figure keeps every degree', () => {
		expect(F.degreesOf(5, F.SWAP.before)).toEqual(F.degreesOf(5, F.SWAP.after));
		expect(F.degreesOf(5, F.SWAP.before)).toEqual([1, 2, 2, 1, 2]);
	});

	it('memory at n = 10^5, sum = 2 * 10^5', () => {
		expect(F.memoryBytes().total).toBe(2_800_004);
	});
});
