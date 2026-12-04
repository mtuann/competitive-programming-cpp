import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { L, lctDemo, type LctInput } from './lct';
import { OVERVIEW, frames, noFlip, preferredPaths, runLct } from './figures';

const run = (n: string, edges: string, ops: string) => {
	const p = lctDemo.parse({ n, edges, ops });
	if (!p.ok) throw new Error(`bad input ${ops}`);
	return runLct(p.value as LctInput);
};
const res = (st: ReturnType<typeof runLct>) => st[st.length - 1].state.result!;

/** brute force: the forest as an edge set */
function brute(input: LctInput) {
	const key = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
	const adj = new Set<string>();
	for (let v = 2; v <= input.n; v += 1) if (input.par[v - 2]) adj.add(key(v, input.par[v - 2]));
	const vals = [0, ...input.vals];
	const path = (u: number, v: number): number[] => {
		const from = new Map<number, number>([[u, 0]]);
		const q = [u];
		for (let i = 0; i < q.length; i += 1)
			for (const e of adj) {
				const [x, y] = e.split('-').map(Number);
				const o = x === q[i] ? y : y === q[i] ? x : 0;
				if (o && !from.has(o)) from.set(o, q[i]), q.push(o);
			}
		if (!from.has(v)) return [];
		const p: number[] = [];
		for (let x = v; x; x = from.get(x)!) p.push(x);
		return p;
	};
	const answers: (number | boolean)[] = [];
	for (const o of input.ops) {
		if (o.k === 's') answers.push(path(o.u, o.v).reduce((a, x) => a + vals[x], 0));
		else if (o.k === 'a') vals[o.u] += o.v;
		else if (o.k === 'c') {
			const ok = adj.has(key(o.u, o.v));
			adj.delete(key(o.u, o.v));
			answers.push(ok);
		} else {
			const ok = path(o.u, o.v).length === 0;
			if (ok) adj.add(key(o.u, o.v));
			answers.push(ok);
		}
	}
	return { answers, edges: [...adj].map((e) => e.split('-').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
}

describe('link-cut tree visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, lctDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, lctDemo, [
			{ n: '0', edges: '', ops: 's1-1' },
			{ n: '10', edges: '', ops: 's1-1' },
			{ n: '3', edges: '1-2 2-3 3-1', ops: 's1-1' },
			{ n: '3', edges: '1-4', ops: 's1-1' },
			{ n: '3', edges: '1-2', ops: 's1-3' },
			{ n: '3', edges: '1-2', ops: '' },
			{ n: '3', edges: '1-2', ops: 'x1-2' },
			{ n: '3', edges: '1-2', ops: 's1-2 s1-2 s1-2 s1-2 s1-2 s1-2' },
		]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('agrees with a brute-force forest, and the arrays stay consistent', () => {
		const rnd = seeded(11);
		for (let round = 0; round < 400; round += 1) {
			const input = lctDemo.random(rnd);
			const st = runLct(input);
			const r = res(st);
			const b = brute(input);
			expect(r.answers, JSON.stringify(input)).toEqual(b.answers);
			expect(r.edges).toEqual(b.edges);
		}
	});

	it('the worked example prints these numbers', () => {
		const f = frames();
		const st = runLct();
		expect(st.length).toBe(70);
		expect(st[f.accessDone].args).toMatchObject({ x: 4, path: '1–2–3–4', sw: 3 });
		expect(st[f.flip].args).toMatchObject({ x: 4, path: '1–2–3–4' });
		expect(st[f.bigSplay].args).toMatchObject({ y: 2, rot: 3, path: '4–3–2–1' });
		expect(st[f.bigSplay + 1].args).toMatchObject({ y: 2, last: 5, old: '1' });
		expect(st[f.answer].args).toMatchObject({ v: 6, s: 20, path: '4–3–2–5–6' });
		expect(st[f.cut].args).toMatchObject({ u: 2, v: 5 });
		expect(st[f.link].args).toMatchObject({ u: 5, v: 4 });
		expect(st[f.link - 1].args).toMatchObject({ r: 2 });
		expect(st[f.answer2].args).toMatchObject({ v: 6, s: 21, path: '1–2–3–4–5–6' });
		const r = res(st);
		expect(r.answers).toEqual([20, true, true, 21]);
		expect([r.rotations, r.switches]).toEqual([20, 13]);
	});

	it('overview and counterexample', () => {
		expect(preferredPaths(OVERVIEW)).toEqual([[1, 3, 6, 9], [2, 5, 7], [4], [8]]);
		const st = runLct(OVERVIEW);
		expect(res(st).rotations).toBe(7);
		expect(noFlip()).toEqual({ right: 5, wrong: 6 });
	});

	it('the guided exercise hints print these numbers', () => {
		// 1: the first access(4) of the example switches 3 preferred children
		expect(runLct()[frames().accessDone].args!.sw).toBe(3);
		// 2: a path of 5, s1-5 then s5-1: both 15; 4 switches and 6 rotations in total
		let st = run('5', '1-2 2-3 3-4 4-5', 's1-5 s5-1');
		expect(res(st).answers).toEqual([15, 15]);
		expect([res(st).switches, res(st).rotations]).toEqual([4, 6]);
		// 3: links 1-2, 2-3, then s1-1 and c1-3: the cut fails although node 1 is the left child of 3 (its right child is 2)
		st = run('3', '', 'l1-2 l2-3 s1-1 c1-3');
		expect(res(st).answers).toEqual([true, true, 1, false]);
		expect(st.find((x) => x.msg === 'cutNo')!.args).toMatchObject({ left: 1, right: 2, path: '1–2–3' });
		// the same cut on the tree built by par[] meets the other shape: 2 is the left child of 3
		st = run('3', '1-2 2-3', 'c1-3');
		expect(st.find((x) => x.msg === 'cutNo')!.args).toMatchObject({ left: 2 });
		// 4: the path 1-2-3-4: l4-1 and l1-4 both return false
		st = run('4', '1-2 2-3 3-4', 'l4-1 l1-4');
		expect(res(st).answers).toEqual([false, false]);
		// 5: a star, a3+7 then s2-3: 2 + 1 + 10 = 13
		st = run('5', '1-2 1-3 1-4 1-5', 'a3+7 s2-3');
		expect(res(st).answers).toEqual([13]);
	});
});
