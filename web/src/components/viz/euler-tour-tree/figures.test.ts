import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { L, ettDemo, type EttInput } from './ett';
import { OVERVIEW, frames, noWrap, runEtt, tourOf } from './figures';

const run = (n: string, edges: string, ops: string) => {
	const p = ettDemo.parse({ n, edges, ops });
	if (!p.ok) throw new Error(`bad input ${ops}`);
	return runEtt(p.value as EttInput);
};
const res = (st: ReturnType<typeof runEtt>) => st[st.length - 1].state.result!;

/** brute force: the forest as an edge set, sides by DFS */
function brute(input: EttInput) {
	const key = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;
	const adj = new Set(input.edges.map(([a, b]) => key(a, b)));
	const vals = [0, ...input.vals];
	const reach = (u: number, block: number) => {
		const seen = new Set([u, block]);
		const q = [u];
		for (let i = 0; i < q.length; i += 1)
			for (const e of adj) {
				const [x, y] = e.split('-').map(Number);
				const o = x === q[i] ? y : y === q[i] ? x : 0;
				if (o && !seen.has(o)) seen.add(o), q.push(o);
			}
		return q;
	};
	const answers: (number | boolean)[] = [];
	for (const o of input.ops) {
		if (o.k === 'q') answers.push(reach(o.u, o.v).reduce((a, x) => a + vals[x], 0));
		else if (o.k === 'a') vals[o.u] += o.v;
		else if (o.k === 'c') {
			const ok = adj.has(key(o.u, o.v));
			adj.delete(key(o.u, o.v));
			answers.push(ok);
		} else if (o.k === 'l') {
			const ok = !reach(o.u, 0).includes(o.v);
			if (ok) adj.add(key(o.u, o.v));
			answers.push(ok);
		}
	}
	return { answers, adj };
}

/** every tour must be a closed walk over its tree using each arc once */
function checkTours(tours: string[][], adj: Set<string>) {
	const arcs = new Set<string>();
	for (const tour of tours) {
		const first = tour[0].split('→')[0];
		let cur = first;
		for (const tok of tour) {
			const [a, c] = tok.split('→');
			expect(a).toBe(cur);
			if (c !== undefined) arcs.add(`${a}-${c}`), (cur = c);
		}
		expect(cur).toBe(first);
	}
	const want = new Set<string>();
	for (const e of adj) {
		const [x, y] = e.split('-');
		want.add(`${x}-${y}`), want.add(`${y}-${x}`);
	}
	expect([...arcs].sort()).toEqual([...want].sort());
}

describe('Euler tour tree visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, ettDemo, { minSteps: 5, maxSteps: 80 });
		checkErrors(expect, ettDemo, [
			{ n: '0', edges: '', ops: 'a1+1' },
			{ n: '8', edges: '', ops: 'a1+1' },
			{ n: '3', edges: '1-2 2-3 3-1', ops: 'a1+1' },
			{ n: '3', edges: '1-4', ops: 'a1+1' },
			{ n: '3', edges: '1-2', ops: 'q1-3' },
			{ n: '3', edges: '1-2', ops: '' },
			{ n: '3', edges: '1-2', ops: 'x1-2' },
			{ n: '3', edges: '1-2', ops: 'q1-2 q1-2 q1-2 q1-2 q1-2 q1-2' },
		]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('agrees with a brute-force forest, and every tour is an Euler tour', () => {
		const rnd = seeded(11);
		for (let round = 0; round < 400; round += 1) {
			const input = ettDemo.random(rnd);
			const st = runEtt(input);
			const r = res(st);
			const b = brute(input);
			expect(r.answers, JSON.stringify(input)).toEqual(b.answers);
			checkTours(r.tours, b.adj);
		}
	});

	it('the worked example prints these numbers', () => {
		const f = frames();
		const st = runEtt();
		expect(st.length).toBe(15);
		expect(st[f.start].state.strips[0].values.join(' ')).toBe('1 1→2 2→3 3 3→2 2→4 4→5 5 5→4 4 4→2 2 2→1 1→6 6 6→1');
		expect(st[f.query].args).toMatchObject({ v: 4, p: 2, sa: 4, sb: 13, s: 9 });
		expect(st[f.query - 1].args).toMatchObject({ i: 5, j: 10 });
		expect(st[f.wrap].args).toMatchObject({ v: 2, p: 4, sa: 13, sb: 4, s: 12, t: 21 });
		expect(st[f.cutSplit].args).toMatchObject({ i: 5, j: 10 });
		expect(st[f.cutDone].state.strips.map((s) => s.values.join(' '))).toEqual(['1 1→2 2→3 3 3→2 2 2→1 1→6 6 6→1', '4→5 5 5→4 4']);
		expect(st[f.reroot - 1].args).toMatchObject({ x: 5, k: 1 });
		expect(st[f.reroot].args).toMatchObject({ x: 3, k: 3 });
		expect(st[f.link].state.strips[0].values.join(' ')).toBe('5 5→4 4 4→5 5→3 3 3→2 2 2→1 1→6 6 6→1 1 1→2 2→3 3→5');
		expect(st[f.link].args).toMatchObject({ len: 16 });
		expect(st[f.answer].args).toMatchObject({ v: 5, p: 3, sa: 21, sb: 9, s: 9, t: 21 });
		const r = res(st);
		expect(r.answers).toEqual([9, 12, true, true, 9]);
		expect([r.splits, r.merges]).toEqual([6, 6]);
	});

	it('overview and counterexample', () => {
		const st = runEtt(OVERVIEW);
		expect(st[2].msg).toBe('between');
		expect(st[2].args).toMatchObject({ s: 9 });
		expect(tourOf(OVERVIEW)[0].length).toBe(16);
		expect(noWrap()).toEqual({ right: 12, wrong: -9 });
	});

	it('the guided exercise hints print these numbers', () => {
		// 1: the example's first query: arcs at 5 and 10, answer 9 (checked above)
		// 2: a star, q1-3 wraps (12), q3-1 does not (3)
		let st = run('5', '1-2 1-3 1-4 1-5', 'q1-3 q3-1');
		expect(st.filter((x) => x.msg === 'wrap' || x.msg === 'between').map((x) => x.msg)).toEqual(['wrap', 'between']);
		expect(res(st).answers).toEqual([12, 3]);
		// 3: the path 1-2-3-4, c2-3 l1-4 q4-1
		st = run('4', '1-2 2-3 3-4', 'c2-3 l1-4 q4-1');
		expect(st.find((x) => x.msg === 'cutDone')!.state.strips.map((s) => s.values.join(' '))).toEqual(['2 2→1 1 1→2', '3 3→4 4 4→3']);
		expect(res(st).answers).toEqual([true, true, 7]);
		// 4: l3-1 on the path 1-2-3 fails; a2+5 q2-1 = 10, and it wraps
		st = run('3', '1-2 2-3', 'l3-1 a2+5 q2-1');
		expect(res(st).answers).toEqual([false, 10]);
		expect(st.some((x) => x.msg === 'wrap')).toBe(true);
		// 5: q2-3 r1 q2-3 on the path 1-2-3-4: 3 both times; the first is "between", the second wraps
		st = run('4', '1-2 2-3 3-4', 'q2-3 r1 q2-3');
		expect(res(st).answers).toEqual([3, 3]);
		expect(st.filter((x) => x.msg === 'wrap' || x.msg === 'between').map((x) => x.msg)).toEqual(['between', 'wrap']);
		expect(st.find((x) => x.msg === 'reroot')!.args).toMatchObject({ x: 1, k: 4 });
	});
});
