import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { hungarianDef, parseMat, formatMat, randomMat } from './hungarian';
import { greedyAssign, hungarianAnswer, hungarianFrames, hungarianRun, scale, TRAP } from './figures';

function bruteMin(a: number[][]): number {
	const n = a.length;
	const m = a[0].length;
	let best = Infinity;
	const used = Array(m).fill(false);
	const go = (i: number, s: number) => {
		if (i === n) return void (best = Math.min(best, s));
		for (let j = 0; j < m; j += 1) if (!used[j]) (used[j] = true), go(i + 1, s + a[i][j]), (used[j] = false);
	};
	go(0, 0);
	return best;
}

describe('hungarian on the CSES sample', () => {
	it('prints the numbers of the page', () => {
		const r = hungarianAnswer();
		expect(r.cost).toBe(33);
		expect(r.dual).toBe(33);
		expect(r.assign).toEqual([0, 4, 1, 3, 2]);
		expect(r.u).toEqual([0, 9, 11, 10, 8]);
		expect(r.v).toEqual([-33, -4, -1, 0, 0]);
		expect(r.paths).toEqual(['1 – 2′', '2 – 1′', '3 – 3′', '4 – 2′ = 1 – 4′']);
		expect(r.deltas).toEqual([[8], [7], [6, 3, 1], [8, 0]]);
	});
	it('frames point at the right steps', () => {
		const st = hungarianRun();
		const f = hungarianFrames();
		expect(f.count).toBe(30);
		expect(st[f.firstShift].args).toMatchObject({ d: 8, j: 2 });
		expect(st[f.secondFlip].args).toMatchObject({ path: '2 – 1′', cost: 15 });
		expect(st[f.busy].args).toMatchObject({ j: 1, w: 2 });
		expect(st[f.thirdShift].args).toMatchObject({ d: 1, rows: '3, 2, 1', j: 3 });
		expect(st[f.thirdFlip].args).toMatchObject({ path: '3 – 3′', cost: 25 });
		expect(st[f.zeroShift].args).toMatchObject({ d: 0, j: 4 });
		expect(st[f.lastFlip].args).toMatchObject({ path: '4 – 2′ = 1 – 4′', cost: 33 });
		expect(missingMessages(st, hungarianDef.messages)).toEqual([]);
	});
	it('reduced costs of the page after row 3', () => {
		const st = hungarianRun();
		const tbl = st[hungarianFrames().thirdFlip].state.panels[0] as { rows: number[][] };
		expect(tbl.rows).toEqual([
			[12, 0, 7, 0],
			[0, 5, 1, 8],
			[0, 0, 0, 1],
			[18, 8, 13, 10],
		]);
	});
});

describe('hungarian vs brute force', () => {
	it('random matrices, rectangular and negative', () => {
		let seed = 7;
		const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed / 2147483648);
		for (let t = 0; t < 300; t += 1) {
			const m = 1 + Math.floor(rand() * 5);
			const n = 1 + Math.floor(rand() * m);
			const a = Array.from({ length: n }, () => Array.from({ length: m }, () => Math.floor(rand() * 41) - 20));
			const r = hungarianAnswer({ n, m, a });
			expect(r.cost).toBe(bruteMin(a));
			expect(r.dual).toBe(r.cost);
			for (let i = 1; i <= n; i += 1) for (let j = 1; j <= m; j += 1) expect(r.u[i] + r.v[j]).toBeLessThanOrEqual(a[i - 1][j - 1]);
		}
	});
	it('parse / format round-trip and errors', () => {
		let seed = 3;
		const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed / 2147483648);
		for (let t = 0; t < 20; t += 1) {
			const x = randomMat(rand);
			const p = parseMat(formatMat(x));
			expect(p.ok && p.input).toEqual(x);
		}
		expect(parseMat('3 2: 1 2 / 3 4 / 5 6').ok).toBe(false);
		expect(parseMat('2 2: 1 2').ok).toBe(false);
		expect(parseMat('2 2: 1 x / 1 2').ok).toBe(false);
	});
});

describe('page numbers', () => {
	it('greedy trap and scale', () => {
		expect(greedyAssign(TRAP)).toEqual({ pick: [1, 2], cost: 1001 });
		expect(bruteMin(TRAP)).toBe(3);
		expect(scale(200, 200)).toEqual({ ops: 8_000_000, bytes: 334_665 });
		expect(scale(500, 500).ops).toBe(125_000_000);
		expect(scale(2000, 2000).ops).toBe(8_000_000_000);
	});
});
