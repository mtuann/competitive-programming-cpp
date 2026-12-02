import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { dsuDemo, dsuSteps, EXAMPLE, L, parseOps, type DsuInput } from './dsu';
import { asRoadConstruction, depths, exampleSteps, linkElementsCounterexample, naiveChainCost, scaleNumbers, workedSteps } from './figures';

const lg = (n: number) => Math.floor(Math.log2(n));

/** Brute-force labelling of the sets after the unite operations. */
function brute(input: DsuInput) {
	const label = Array.from({ length: input.n }, (_, i) => i);
	const answers: boolean[] = [];
	for (const o of input.ops) {
		if (o.kind === 'same') answers.push(label[o.a] === label[o.b]);
		else {
			const from = label[o.b];
			const to = label[o.a];
			for (let x = 0; x < input.n; x++) if (label[x] === from) label[x] = to;
		}
	}
	const counts = new Map<number, number>();
	for (const l of label) counts.set(l, (counts.get(l) ?? 0) + 1);
	return { label, answers, components: counts.size, largest: Math.max(...counts.values()) };
}

describe('dsu visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, dsuDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, dsuDemo, [
			{ n: '1', ops: '0-0' },
			{ n: '11', ops: '0-1' },
			{ n: '5', ops: '0-5' },
			{ n: '5', ops: '0+1' },
			{ n: '5', ops: '' },
			{ n: '5', ops: Array(13).fill('0-1').join(' ') },
		]);
	});

	it('code panel lines come from the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('matches a brute-force labelling, keeps the invariant and the depth bound on random inputs', () => {
		const rnd = seeded(2024);
		for (let t = 0; t < 300; t++) {
			const input = dsuDemo.random(rnd);
			const steps = collect(dsuSteps(input));
			const b = brute(input);
			const last = steps.at(-1)!.state;
			expect(last.components).toBe(b.components);
			expect(last.largest).toBe(b.largest);
			const sameAnswers = steps.filter((s) => s.msg === 'sameYes' || s.msg === 'sameNo').map((s) => s.msg === 'sameYes');
			expect(sameAnswers).toEqual(b.answers);
			for (const s of steps) {
				const { parent, size, n } = s.state;
				const root = (x: number): number => (parent[x] === x ? x : root(parent[x]));
				const total = parent.reduce((acc, p, x) => acc + (p === x ? size[x] : 0), 0);
				expect(total).toBe(n);
				for (const d of depths(parent)) expect(d).toBeLessThanOrEqual(lg(n));
				for (let x = 0; x < n; x++) expect(parent[root(x)]).toBe(root(x));
			}
		}
	});

	it('worked example numbers printed on the page', () => {
		const s = exampleSteps();
		const w = workedSteps();
		expect(s.length).toBe(19);
		const at = (k: keyof typeof w) => s[w[k]].state;
		expect(at('tie').parent).toEqual([0, 0, 0, 2, 4, 5, 6, 7, 8]);
		expect(at('tie').size[0]).toBe(4);
		expect(at('tie').size[2]).toBe(2);
		expect(depths(at('tie').parent)[3]).toBe(2);
		expect(at('twoTrees').parent).toEqual([0, 0, 0, 2, 4, 4, 4, 6, 8]);
		expect(at('twoTrees').components).toBe(3);
		expect(s[w.walk3].args?.path).toBe('3 → 2 → 0');
		expect(at('compress3').parent).toEqual([0, 0, 0, 0, 4, 4, 4, 6, 8]);
		expect(at('join').parent).toEqual([0, 0, 0, 0, 0, 4, 4, 4, 8]);
		expect(at('join').size[0]).toBe(8);
		expect(Math.max(...depths(at('join').parent))).toBe(2);
		expect(at('join').components).toBe(2);
		expect(at('reject').parent[5]).toBe(0);
		expect(at('reject').components).toBe(2);
		expect(at('swap').parent[8]).toBe(0);
		expect(at('swap').size[0]).toBe(9);
		expect(asRoadConstruction().output).toEqual(['8 2', '7 2', '6 4', '5 4', '4 4', '3 4', '2 8', '2 8', '1 9']);
		expect(EXAMPLE.ops.length).toBe(9);
	});

	it('guided exercise answers', () => {
		const star = collect(dsuSteps({ n: 6, ops: parseOps('0-1 1-2 2-3 3-4 4-5', 6)! })).at(-1)!.state;
		expect(star.parent).toEqual([0, 0, 0, 0, 0, 0]);
		const deep = collect(dsuSteps({ n: 8, ops: parseOps('0-1 2-3 4-5 6-7 0-2 4-6 0-4 ?7-1', 8)! }));
		const before = deep.find((x) => x.msg === 'walk' && x.args?.op === 'same(7, 1)')!;
		expect(depths(before.state.parent)[7]).toBe(3);
		expect(deep.at(-1)!.state.parent[7]).toBe(0);
		expect(deep.at(-1)!.state.parent[6]).toBe(0);
		expect(deep.some((x) => x.msg === 'sameYes')).toBe(true);
	});

	it('counterexample and scaling numbers', () => {
		const c = linkElementsCounterexample('en');
		expect(c.okParent).toEqual([0, 0, 0]);
		expect(c.badParent).toEqual([2, 1, 2]);
		expect(c.findBad).toEqual([2, 1, 2]);
		expect(naiveChainCost(5)).toEqual({ linkHops: 0, findHops: 10, depth0: 4 });
		expect(naiveChainCost(1000).findHops).toBe((1000 * 999) / 2);
		// How Far It Scales: 2m(floor(log2 n) + 1) with n = m
		expect([1e3, 1e4, 1e5, 1e6].map((n) => 2 * n * (lg(n) + 1))).toEqual([2e4, 2.8e5, 3.4e6, 4e7]);
		expect(lg(1e5) + 1).toBe(17);
		expect(lg(1e6)).toBe(19);
		expect(lg(1000)).toBe(9);
	});

	it('going-deeper examples', () => {
		// reversed time (CF 722C sample): a = [1, 3, 2, 5], destroy order 3 4 1 2 -> 5 4 3 0
		const a = [1, 3, 2, 5];
		const order = [3, 4, 1, 2];
		const parent = a.map((_, i) => i);
		const sum = [...a];
		const alive = a.map(() => false);
		const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
		const join = (x: number, y: number) => {
			x = find(x);
			y = find(y);
			if (x !== y) (parent[y] = x), (sum[x] += sum[y]);
		};
		const res: number[] = [];
		let best = 0;
		for (let i = order.length - 1; i >= 0; i--) {
			res[i] = best;
			const p = order[i] - 1;
			alive[p] = true;
			if (p > 0 && alive[p - 1]) join(p, p - 1);
			if (p + 1 < a.length && alive[p + 1]) join(p, p + 1);
			best = Math.max(best, sum[find(p)]);
		}
		expect(res).toEqual([5, 4, 3, 0]);
		// parity DSU on the triangle 0-1, 1-2, 2-0
		const par = [0, 1, 2];
		const d = [0, 0, 0];
		const sz = [1, 1, 1];
		const pf = (x: number): [number, number] => {
			if (par[x] === x) return [x, 0];
			const [r, p] = pf(par[x]);
			par[x] = r;
			d[x] ^= p;
			return [r, d[x]];
		};
		const add = (u: number, v: number) => {
			let [ra, pa] = pf(u);
			let [rb, pb] = pf(v);
			if (ra === rb) return pa !== pb;
			if (sz[ra] < sz[rb]) ([ra, rb] = [rb, ra]), ([pa, pb] = [pb, pa]);
			par[rb] = ra;
			d[rb] = pa ^ pb ^ 1;
			sz[ra] += sz[rb];
			return true;
		};
		expect(add(0, 1)).toBe(true);
		expect(add(1, 2)).toBe(true);
		expect([pf(1)[1], pf(2)[1]]).toEqual([1, 0]);
		expect(add(2, 0)).toBe(false);
		// next free position: n = 5, delete 2 and 3 -> find(2) = 4
		const nxt = [0, 1, 2, 3, 4, 5, 6];
		const nf = (x: number): number => (nxt[x] === x ? x : (nxt[x] = nf(nxt[x])));
		nxt[2] = 3;
		nxt[3] = 4;
		expect(nf(2)).toBe(4);
		// root metadata: values 5 3 8, unite(0,1), unite(1,2) -> sum 16, min 3
		expect([5 + 3 + 8, Math.min(5, 3, 8)]).toEqual([16, 3]);
		// Ackermann values A_1(1)=3, A_2(1)=7, A_3(1)=2047, and A_2(2047) has more than 600 digits
		const A2 = (j: number) => 2 ** (j + 1) * (j + 1) - 1;
		expect([2 * 1 + 1, A2(1), A2(A2(1))]).toEqual([3, 7, 2047]);
		expect(2048 * Math.log10(2) + Math.log10(2048)).toBeGreaterThan(600);
	});
});

describe('how far it scales: memory and recursion', () => {
	it('prints the bytes and depths of the page', () => {
		const rc = scaleNumbers(100000);
		expect(rc.bytes).toBe(800000);
		expect(rc.percentOfLimit).toBeLessThan(0.31);
		expect(rc.percentOfLimit).toBeGreaterThan(0.29);
		expect(rc.depth).toBe(16);
		expect(rc.calls).toBe(17);
		expect(scaleNumbers(10_000_000).bytes).toBe(80000000);
		expect(scaleNumbers(1_000_000).calls).toBe(20);
	});
});
