import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { chain, counterexample, overview, overviewNumbers, pairingPasses, stepIndex } from './figures';
import { bruteOps, EXAMPLE, Forest, heapSteps, L, LEFTIST_CODE, leftistDemo, runOps, type HeapInput, type Op } from './leftist';

function checkHeap(f: Forest, v: number): number {
	if (!v) return 0;
	const l = f.lc[v];
	const r = f.rc[v];
	if (l) expect(f.before(v, l)).toBe(true);
	if (r) expect(f.before(v, r)).toBe(true);
	expect(f.dist[l]).toBeGreaterThanOrEqual(f.dist[r]);
	expect(f.dist[v]).toBe(f.dist[r] + 1);
	const size = 1 + checkHeap(f, l) + checkHeap(f, r);
	expect(2 ** f.dist[v] - 1).toBeLessThanOrEqual(size);
	return size;
}

describe('leftist heap demo (leftist-heap-meldable-pq.cpp)', () => {
	it('passes the engine contract', () => checkDemoContract(expect, leftistDemo, { minSteps: 10, maxSteps: 80 }));
	it('every code line exists', () => {
		for (const v of Object.values(L)) expect(v).toBeGreaterThan(0);
		expect(LEFTIST_CODE).toContain('rc[x] = merge(rc[x], y);');
	});
	it('matches the brute force and keeps the leftist invariants', () => {
		const r = seeded(11);
		for (let k = 0; k < 500; k++) {
			const n = randInt(r, 1, 12);
			const keys = Array.from({ length: n }, () => randInt(r, 1, k % 2 ? 4 : 99));
			const ops: Op[] = Array.from({ length: randInt(r, 1, 30) }, () => (r() < 0.6 ? { t: 1, x: randInt(r, 1, n), y: randInt(r, 1, n) } : { t: 2, x: randInt(r, 1, n) }));
			const input: HeapInput = { keys, ops };
			expect(runOps(input)).toEqual(bruteOps(input));
			const f = new Forest(keys);
			for (const op of ops) op.t === 1 ? f.meld(op.x, op.y) : f.pop(op.x);
			for (let v = 1; v <= n; v++) if (!f.dead[v] && f.rootOf(v) === v) checkHeap(f, v);
		}
	});
	it('the stepped run ends in the same forest and output as the plain run', () => {
		const steps = collect(heapSteps(EXAMPLE, 'en'));
		expect(runOps(EXAMPLE)).toEqual([2, 3]);
		expect(steps[steps.length - 1].msg).toBe('end');
		expect(steps[steps.length - 1].args?.out).toBe('2 3');
	});
	it('the Luogu P3377 sample', () => {
		const input: HeapInput = { keys: [1, 5, 4, 2, 3], ops: [{ t: 1, x: 1, y: 5 }, { t: 1, x: 2, y: 5 }, { t: 2, x: 2 }, { t: 1, x: 4, y: 2 }, { t: 2, x: 2 }] };
		expect(runOps(input)).toEqual([1, 2]);
	});
});

describe('page numbers', () => {
	it('overview: two heaps of dist 2 melded into a heap of dist 2', () => {
		expect(overviewNumbers()).toEqual({ rootA: 1, rootB: 5, distA: 2, distB: 2, spineA: 2, spineB: 2, root: 1, dist: 2, spine: 2 });
		const o = overview('en');
		expect(o.before.nodes.length).toBe(7);
		expect(o.after.nodes.filter((n) => n.parent === null).map((n) => n.id)).toEqual([1]);
		// final shape: 1 -> (5 -> (3 -> 4, 7), 6), 2
		const par = Object.fromEntries(o.after.nodes.map((n) => [n.id, n.parent]));
		expect(par).toEqual({ 1: null, 5: 1, 3: 5, 4: 3, 7: 3, 6: 5, 2: 1 });
	});
	it('worked example step indices and states', () => {
		const ix = stepIndex();
		expect(ix).toEqual({ total: 70, start: 36, down1: 38, down5: 40, null3: 42, swap5: 46, swap1: 48, meldDone: 50, pop1: 61 });
		const steps = collect(heapSteps(EXAMPLE, 'en'));
		expect(steps[ix.down1].state.stack).toEqual(['merge(#1, #5)', 'merge(#3, #5)']);
		expect(steps[ix.down5].state.stack).toEqual(['merge(#1, #5)', 'merge(#3, #5)', 'merge(#7, #3)']);
		expect(steps[ix.swap5].args).toMatchObject({ dl: 1, dr: 2 });
		expect(steps[ix.swap1].args).toMatchObject({ dl: 1, dr: 2 });
		expect(steps[ix.meldDone].args).toMatchObject({ k: 2, d: 2 });
		expect(steps[ix.pop1].args).toMatchObject({ k: 2, kc: 3 });
	});
	it('counterexample: the right spine without the swap', () => {
		expect(chain(5, true)).toMatchObject({ root: 5, spine: 1, dist: 1, calls: 2 });
		expect(chain(5, false)).toMatchObject({ root: 5, spine: 5, dist: 5, calls: 6 });
		expect(chain(1000, true)).toMatchObject({ spine: 1, calls: 2 });
		expect(chain(1000, false)).toMatchObject({ spine: 1000, calls: 1001 });
		const ce = counterexample('vi');
		expect(ce.good.nodes.length).toBe(5);
		expect(ce.bad.nodes.length).toBe(5);
	});
	it('guided exercise answers', () => {
		const q2: HeapInput = { keys: EXAMPLE.keys, ops: [...EXAMPLE.ops, { t: 2, x: 4 }] };
		expect(runOps(q2)).toEqual([2, 3, 4]);
		const f2 = new Forest(q2.keys);
		for (const op of q2.ops) op.t === 1 ? f2.meld(op.x, op.y) : f2.pop(op.x);
		expect(f2.rootOf(4)).toBe(3);
		const q3: HeapInput = { keys: [5, 4, 3, 2, 1], ops: [2, 3, 4, 5].map((y) => ({ t: 1, x: 1, y }) as Op) };
		const s3 = collect(heapSteps(q3, 'en'));
		const lastMeld = s3.findLastIndex((s) => s.msg === 'meld.roots');
		expect(s3.slice(lastMeld).filter((s) => s.msg.startsWith('m.') && s.msg !== 'm.swapkids' && s.msg !== 'm.noswap' && s.msg !== 'm.dist' && s.msg !== 'm.down' && s.msg !== 'm.downnull').length).toBe(2);
		const f3 = new Forest(q3.keys);
		for (const op of q3.ops) op.t === 1 && f3.meld(op.x, op.y);
		expect(f3.rootOf(1)).toBe(5);
		expect([5, 4, 3, 2, 1].map((v) => f3.dist[v])).toEqual([1, 1, 1, 1, 1]);
		expect([5, 4, 3, 2].map((v) => f3.lc[v])).toEqual([4, 3, 2, 1]);
		const q4: HeapInput = { keys: [7, 7, 7], ops: [{ t: 1, x: 3, y: 2 }, { t: 1, x: 2, y: 1 }, { t: 2, x: 3 }, { t: 2, x: 3 }, { t: 2, x: 1 }] };
		expect(runOps(q4)).toEqual([7, 7, -1]);
		const f4 = new Forest(q4.keys);
		f4.meld(3, 2), f4.meld(2, 1);
		expect([f4.pop(3), f4.pop(3)]).toEqual([1, 2]);
		const q5: HeapInput = { keys: [4, 1], ops: [{ t: 1, x: 1, y: 2 }, { t: 1, x: 2, y: 1 }, { t: 2, x: 1 }, { t: 1, x: 1, y: 2 }] };
		expect(collect(heapSteps(q5, 'en')).map((s) => s.msg).filter((m) => m.startsWith('meld.') && m !== 'meld.roots' && m !== 'meld.done')).toEqual(['meld.same', 'meld.dead']);
		// check yourself 1: heap 1 (children 4, 7) merged with 3
		const c1 = new Forest([1, 4, 7, 3]);
		c1.meld(1, 2), c1.meld(1, 3);
		expect([c1.lc[1], c1.rc[1], c1.dist[1]]).toEqual([2, 3, 2]);
		c1.meld(1, 4);
		expect([c1.rootOf(4), c1.lc[1], c1.rc[1], c1.dist[1], c1.lc[4], c1.rc[4], c1.dist[4]]).toEqual([1, 2, 4, 2, 3, 0, 1]);
	});
	it('pairing heap pop: pairs (9,2) (8,4) (7,6), then right to left', () => {
		const p = pairingPasses();
		expect(p.pass1Roots).toEqual([2, 4, 6]);
		expect(p.root).toBe(2);
		expect(p.rootChildren).toEqual([4, 9]);
		expect(p.before.length).toBe(7);
		expect(p.pass2.length).toBe(6);
	});
});
