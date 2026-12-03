import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { neighboursOf, type TreeInput } from '../engines/tree-ops/types';
import { matchingCode, matchingLines, messages, oneStateDef, oneStateMessages, randomRelabelled, PATH3 } from './matching';
import { EXAMPLE, matchingDef, matchingFrames, matchingRun, matchingSteps, scaleNumbers } from './figures';

/** Maximum matching by trying every subset of the n - 1 edges. */
function brute(t: TreeInput): number {
	const edges = t.parent.map((p, v) => [p, v]).filter(([p]) => p >= 0);
	let best = 0;
	for (let mask = 0; mask < 1 << edges.length; mask += 1) {
		const used = new Set<number>();
		let ok = true;
		let cnt = 0;
		edges.forEach(([a, b], e) => {
			if (!(mask >> e & 1)) return;
			if (used.has(a) || used.has(b)) ok = false;
			used.add(a), used.add(b), (cnt += 1);
		});
		if (ok) best = Math.max(best, cnt);
	}
	return best;
}

describe('tree dp: maximum matching', () => {
	it('code panel lines come from the real template', () => {
		for (const [k, v] of Object.entries(matchingLines)) expect(v, k).toBeGreaterThan(0);
		expect(matchingCode).toContain('tree_matching');
	});

	it('worked example numbers printed on the page', () => {
		const r = matchingRun(EXAMPLE);
		const lab = (a: number[]) => a.map((v) => v + 1);
		expect(lab(r.order)).toEqual([1, 3, 5, 6, 7, 2, 4, 8]);
		// skip|take per vertex 1..8
		expect(r.skip).toEqual([3, 0, 0, 0, 1, 0, 0, 0]);
		expect(r.take).toEqual([3, 0, 1, 1, 2, 0, 0, 0]);
		expect(r.answer).toBe(3);
		expect(r.matched.length).toBe(3);
		const steps = matchingSteps();
		const f = matchingFrames();
		expect(f.count).toBe(10);
		expect(steps[f.four].args?.tries).toBe('8: 0 − 0 + 0 + 1 = 1');
		expect(steps[f.five].args?.tries).toBe('2: 1 − 0 + 0 + 1 = 2, 4: 1 − 1 + 0 + 1 = 1');
		expect(steps[f.root].args?.tries).toBe('3: 3 − 1 + 0 + 1 = 3, 5: 3 − 2 + 1 + 1 = 3');
		expect(steps[f.done].args).toMatchObject({ s: 3, t: 3, ans: 3 });
	});

	it('matches brute force on random relabelled trees, and the walk-back is a real matching', () => {
		const rand = seeded(11);
		for (let k = 0; k < 300; k += 1) {
			const t = randomRelabelled(rand);
			const r = matchingRun(t);
			expect(r.answer).toBe(brute(t));
			const used = new Set<number>();
			for (const v of r.matched) {
				const p = t.parent[v];
				expect(used.has(v) || used.has(p)).toBe(false);
				used.add(v), used.add(p);
			}
			expect(r.matched.length).toBe(r.answer);
			const steps = collect(matchingDef.run(t, {}), 2000);
			expect(steps.length).toBe(t.n + 2);
			expect(missingMessages(steps, messages)).toEqual([]);
			expect(neighboursOf(t).length).toBe(t.n);
		}
	});

	it('the one-state counterexample prints 2 on the path 1 - 2 - 3 (true answer 1)', () => {
		const steps = collect(oneStateDef.run(PATH3, {}), 100);
		expect(steps.at(-1)!.state.result).toEqual({ answer: 2 });
		expect(brute(PATH3)).toBe(1);
		expect(missingMessages(steps, oneStateMessages)).toEqual([]);
	});

	it('How Far It Scales numbers', () => {
		const s = scaleNumbers();
		expect(s.stack).toBe(16_000_000);
		expect(s.adjBytes).toBe(6_400_016);
		expect(s.intArrays).toBe(3_200_012);
		expect(s.total).toBe(9_600_028);
	});

	it('numbers of the guided exercise, the mistakes and Check Yourself', () => {
		// parent arrays in page labels (0 = root), converted to engine ids
		const tree = (par: number[]): TreeInput => ({ n: par.length, parent: par.map((p) => p - 1), root: 0 });
		const st = (t: TreeInput) => {
			const r = matchingRun(t);
			return r.skip.map((x, v) => `${x}|${r.take[v]}`);
		};
		const path4 = tree([0, 1, 2, 3]);
		expect(st(path4)).toEqual(['1|2', '1|1', '0|1', '0|0']);
		expect(matchingRun(path4).answer).toBe(2);
		const star = tree([0, 1, 1, 1, 1, 1]);
		expect(st(star)[0]).toBe('0|1');
		const no8 = tree([0, 5, 1, 5, 1, 3, 3]);
		expect(st(no8)[4]).toBe('0|1');
		expect(matchingRun(no8).answer).toBe(2);
		// buggy evaluation orders / parent not skipped, on adjacency in increasing id order
		const buggy = (t: TreeInput, order: number[], skipParent: boolean) => {
			const nb = neighboursOf(t);
			const sk = Array(t.n).fill(0), tk = Array(t.n).fill(0);
			for (const u of order) {
				const ch = nb[u].filter((v) => !skipParent || v !== t.parent[u]);
				for (const v of ch) sk[u] += Math.max(sk[v], tk[v]);
				for (const v of ch) tk[u] = Math.max(tk[u], sk[u] - Math.max(sk[v], tk[v]) + sk[v] + 1);
			}
			return Math.max(sk[t.root], tk[t.root]);
		};
		const path3 = tree([0, 1, 2]);
		expect(buggy(path3, [2, 1, 0], false)).toBe(2); // mistake 1
		expect(buggy(path4, [0, 1, 2, 3], true)).toBe(1); // Check Yourself 2: forward loop
		expect(buggy(star, [0, 1, 2, 3, 4, 5], true)).toBe(1);
		expect(buggy(EXAMPLE, [7, 6, 5, 4, 3, 2, 1, 0], true)).toBe(2); // mistake 6: id order
	});
});
