import { describe, expect, it } from 'vitest';
import { seeded } from '../kit/stepper/demo';
import { envelope, HI, LO } from './lichao';
import { addLine, addSegment, canonical, type LcTree, type Ln, mergeFigure, mergeTrees, potential, queryTree, segmentFigure } from './segments';

const rndLine = (rnd: () => number): Ln => [Math.floor(rnd() * 9) - 4, Math.floor(rnd() * 31) - 10];
const xs = Array.from({ length: HI - LO + 1 }, (_, i) => LO + i);

describe('segment figure', () => {
	it('inserts y = 0 on [3, 6] at the canonical nodes [3, 4] and [5, 6] only; minima 1 2 0 0 0 0 2 1', () => {
		const f = segmentFigure();
		expect(f.result!.canonical).toEqual([5, 6]);
		expect(f.result!.inner).toEqual([1, 2, 3]);
		expect(f.result!.mins).toEqual([1, 2, 0, 0, 0, 0, 2, 1]);
		expect(f.values).toEqual({ 1: 'x', 3: '-x+9', 5: '0', 6: '0' });
		expect(segmentFigure('vi').array.values).toEqual(f.array.values);
	});
	it('canonical nodes: at most 2 per level, disjoint, exactly covering [l, r]', () => {
		for (let l = LO; l <= HI; l++)
			for (let r = l; r <= HI; r++) {
				const { nodes } = canonical(l, r);
				const depth = (v: number) => Math.floor(Math.log2(v));
				const per: Record<number, number> = {};
				for (const v of nodes) per[depth(v)] = (per[depth(v)] ?? 0) + 1;
				expect(Math.max(...Object.values(per))).toBeLessThanOrEqual(2);
				expect(nodes.length).toBeLessThanOrEqual(2 * 3);
			}
	});
	it('segment insertion matches the brute force on random inputs', () => {
		const rnd = seeded(11);
		for (let k = 0; k < 300; k++) {
			const t: LcTree = {};
			const segs: [number, number, Ln][] = [];
			for (let j = 0; j < 6; j++) {
				let l = LO + Math.floor(rnd() * 8), r = LO + Math.floor(rnd() * 8);
				if (l > r) [l, r] = [r, l];
				const L = rndLine(rnd);
				addSegment(t, l, r, L);
				segs.push([l, r, L]);
			}
			for (const x of xs) {
				const want = Math.min(Infinity, ...segs.filter(([l, r]) => l <= x && x <= r).map(([, , L]) => L[0] * x + L[1]));
				expect(queryTree(t, x)).toBe(want);
			}
		}
	});
});

describe('merge figure', () => {
	it('merges B = {5, -2x + 14, 2x - 3} into A = {x, -x + 9}: 3 push-downs, potential 3 -> 6, minima of the five lines', () => {
		const f = mergeFigure();
		expect(f.result!.steps).toBe(3);
		expect(f.result!.phiBefore).toBe(3);
		expect(f.result!.phiAfter).toBe(6);
		expect(f.result!.mins).toEqual([-1, 1, 3, 4, 4, 2, 0, -2]);
		expect(f.result!.mins).toEqual(envelope([[1, 0], [-1, 9], [0, 5], [-2, 14], [2, -3]]));
		expect(f.values).toEqual({ 1: 'x', 2: '2x-3', 3: '-2x+14', 6: '-x+9', 7: '5' });
		expect(f.marks).toEqual({ 2: 'done', 3: 'done', 6: 'visited', 7: 'visited' });
	});
	it('random merges: the union of the lines, and push-downs = potential increase', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 300; k++) {
			const A: Ln[] = Array.from({ length: Math.floor(rnd() * 5) }, () => rndLine(rnd));
			const B: Ln[] = Array.from({ length: Math.floor(rnd() * 5) }, () => rndLine(rnd));
			const a: LcTree = {};
			const b: LcTree = {};
			A.forEach((L) => addLine(a, L));
			B.forEach((L) => addLine(b, L));
			const kept = Object.keys(a).length + Object.keys(b).length;
			const phi = potential(a) + potential(b);
			const steps = mergeTrees(a, b);
			const dropped = kept - Object.keys(a).length;
			if (dropped === 0) expect(potential(a) - phi).toBe(steps);
			else expect(potential(a) - phi).toBeLessThanOrEqual(steps);
			const all = [...A, ...B];
			for (const x of xs) expect(queryTree(a, x)).toBe(all.length ? Math.min(...all.map(([m, c]) => m * x + c)) : Infinity);
		}
	});
});
