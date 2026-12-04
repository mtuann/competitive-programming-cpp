import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import {
	JUMP_ORDER,
	SCAN_EXAMPLE,
	blelloch,
	blellochSteps,
	exclusiveBrute,
	hillisSteele,
	jumpMessages,
	jumpSteps,
	listFromOrder,
	messages,
	pointerJumping,
	pow2ceil,
	walkBrute,
} from './scan';
import { cf291, jumpFigureSteps, overview, scanIndex, scanSteps } from './figures';

describe('models', () => {
	it('Blelloch and Hillis-Steele equal the sequential scans, with exact costs', () => {
		const rng = seeded(7);
		for (let round = 0; round < 400; round++) {
			const n = randInt(rng, 1, 70);
			const a = Array.from({ length: n }, () => randInt(rng, -50, 50));
			const b = blelloch(a);
			expect(b.out).toEqual(exclusiveBrute(a));
			const m = pow2ceil(n);
			const L = Math.log2(m);
			expect(b.cost).toEqual({ work: 2 * (m - 1), span: 2 * L + 1 });
			const h = hillisSteele(a);
			expect(h.out).toEqual(a.map((_, i) => exclusiveBrute(a)[i] + a[i]));
			let hw = 0;
			let hs = 0;
			for (let d = 1; d < n; d *= 2) (hw += n - d), hs++;
			expect(h.cost).toEqual({ work: hw, span: hs });
		}
	});
	it('pointer jumping equals a walk, in ceil(log2(n - 1)) rounds', () => {
		const rng = seeded(9);
		for (let round = 0; round < 300; round++) {
			const n = randInt(rng, 1, 60);
			const order = Array.from({ length: n }, (_, i) => i);
			for (let i = n - 1; i > 0; i--) {
				const j = randInt(rng, 0, i);
				[order[i], order[j]] = [order[j], order[i]];
			}
			const nxt = listFromOrder(order);
			const w = Array.from({ length: n }, () => randInt(rng, 1, 9));
			const r = pointerJumping(nxt, w);
			const b = walkBrute(nxt, w);
			expect(r.dist).toEqual(b.map((x) => x.dist));
			expect(r.root).toEqual(b.map((x) => x.root));
			expect(r.cost.span).toBe(n <= 2 ? 0 : Math.ceil(Math.log2(n - 1)));
			expect(r.cost.work).toBe(n * r.cost.span);
		}
	});
});

describe('printed numbers', () => {
	it('worked example and How Far It Scales', () => {
		const b = blelloch(SCAN_EXAMPLE);
		expect(b.out).toEqual([0, 3, 4, 11, 11, 15, 16, 22]);
		expect(b.cost).toEqual({ work: 14, span: 7 });
		expect(b.rounds[1]).toEqual([3, 4, 7, 7, 4, 5, 6, 9]);
		expect(b.rounds[2]).toEqual([3, 4, 7, 11, 4, 5, 6, 14]);
		expect(b.rounds[3]).toEqual([3, 4, 7, 11, 4, 5, 6, 25]);
		expect(b.rounds[4]).toEqual([3, 4, 7, 11, 4, 5, 6, 0]);
		expect(b.rounds[5]).toEqual([3, 4, 7, 0, 4, 5, 6, 11]);
		expect(b.rounds[6]).toEqual([3, 0, 7, 4, 4, 11, 6, 16]);
		expect(b.rounds[7]).toEqual([0, 3, 4, 11, 11, 15, 16, 22]);
		expect(hillisSteele(SCAN_EXAMPLE).cost).toEqual({ work: 17, span: 3 });
		expect(hillisSteele(SCAN_EXAMPLE).out).toEqual([3, 4, 11, 11, 15, 16, 22, 25]);
		// n = 5 is padded to 8
		expect(blelloch([2, 5, 1, 4, 3])).toEqual(expect.objectContaining({ out: [0, 2, 7, 8, 12], cost: { work: 14, span: 7 } }));
		// pointer jumping on the page's list
		const j = pointerJumping(listFromOrder(JUMP_ORDER), Array(8).fill(1));
		expect(JUMP_ORDER.map((v) => j.dist[v])).toEqual([7, 6, 5, 4, 3, 2, 1, 0]);
		expect(j.cost).toEqual({ work: 24, span: 3 });
		expect(j.rounds[1].d).toEqual([2, 1, 2, 2, 0, 2, 2, 2]);
		expect(j.rounds[2].d).toEqual([4, 1, 4, 3, 0, 4, 2, 4]);
		// 291D, n = 6: a after each step
		const p = pointerJumping([1, 2, 3, 4, 5, 5], Array(6).fill(1));
		expect(p.rounds.map((r) => r.d)).toEqual([
			[1, 1, 1, 1, 1, 0],
			[2, 2, 2, 2, 1, 0],
			[4, 4, 3, 2, 1, 0],
			[5, 4, 3, 2, 1, 0],
		]);
		expect(p.rounds.map((r) => r.p)).toEqual([
			[1, 2, 3, 4, 5, 5],
			[2, 3, 4, 5, 5, 5],
			[4, 5, 5, 5, 5, 5],
			[5, 5, 5, 5, 5, 5],
		]);
	});
});

describe('How Far It Scales table (n = 1e6)', () => {
	it('work, span and floor(W/p + S)', () => {
		const n = 1e6;
		const m = pow2ceil(n);
		const L = Math.log2(m);
		let hw = 0;
		let hs = 0;
		for (let d = 1; d < n; d *= 2) (hw += n - d), hs++;
		const R = Math.ceil(Math.log2(n - 1));
		const bound = (W: number, S: number, p: number) => Math.floor(W / p + S);
		expect([m, 2 * (m - 1), 2 * L + 1]).toEqual([1048576, 2097150, 41]);
		expect([hw, hs, R, n * R]).toEqual([18951425, 20, 20, 2e7]);
		expect([bound(2 * (m - 1), 2 * L + 1, 8), bound(2 * (m - 1), 2 * L + 1, 64)]).toEqual([262184, 32808]);
		expect([bound(hw, hs, 8), bound(hw, hs, 64)]).toEqual([2368948, 296136]);
		expect([bound(n * R, R, 8), bound(n * R, R, 64)]).toEqual([2500020, 312520]);
		expect(Math.round((2 * (m - 1)) / (2 * L + 1))).toBe(51150);
		expect(Math.ceil(Math.log2(999))).toBe(10);
	});
});

describe('visualizer and figures', () => {
	it('steps: one per round, messages exist, last row is the scan', () => {
		const rng = seeded(3);
		for (let round = 0; round < 80; round++) {
			const n = randInt(rng, 1, 8);
			const a = Array.from({ length: n }, () => randInt(rng, -99, 99));
			const S = collect(blellochSteps(a));
			expect(missingMessages(S, messages)).toEqual([]);
			const L = Math.log2(pow2ceil(n));
			expect(S.length).toBe(2 * L + 3); // init + L up + reset + L down + done
			const last = S[S.length - 1].state;
			expect(last.cells[last.cells.length - 1].slice(0, n)).toEqual(exclusiveBrute(a));
			expect(S[S.length - 1].vars?.span).toBe(2 * L + 1);
		}
		const S = scanSteps();
		expect(S.length).toBe(9);
		expect(scanIndex(S)).toEqual({ firstUp: 1, lastUp: 3, reset: 4, firstDown: 5, lastDown: 7, done: 8, total: 9 });
		expect(overview('en').state.cells.length).toBe(8);
		expect(overview('vi').caption).toContain('25');
		const J = jumpFigureSteps();
		expect(missingMessages(J, jumpMessages)).toEqual([]);
		expect(J.length).toBe(5);
		expect(cf291('en').state.cells[3]).toEqual(['5 →5', '4 →5', '3 →5', '2 →5', '1 →5', '0 →5']);
		expect(collect(jumpSteps([0])).length).toBe(2);
	});
});
