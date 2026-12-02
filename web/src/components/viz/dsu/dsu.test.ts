import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { dsuDemo, dsuSteps, EXAMPLE, L, parseOps, type DsuInput } from './dsu';
import { asRoadConstruction, depths, exampleSteps, linkElementsCounterexample, naiveChainCost, scaleNumbers, workedSteps } from './figures';

const lg = (n: number) => Math.floor(Math.log2(n));

/** Brute-force labelling of the sets after the unite operations (elements 1..n). */
function brute(input: DsuInput) {
	const label = Array.from({ length: input.n }, (_, i) => i + 1);
	const at = (x: number) => x - 1;
	const answers: boolean[] = [];
	for (const o of input.ops) {
		if (o.kind === 'same') answers.push(label[at(o.a)] === label[at(o.b)]);
		else {
			const from = label[at(o.b)];
			const to = label[at(o.a)];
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
			{ n: '1', ops: '1-1' },
			{ n: '11', ops: '1-2' },
			{ n: '5', ops: '1-6' },
			{ n: '5', ops: '0-1' },
			{ n: '5', ops: '1+2' },
			{ n: '5', ops: '' },
			{ n: '5', ops: Array(13).fill('1-2').join(' ') },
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
				expect(parent.length).toBe(n + 1);
				expect(parent[0]).toBe(0);
				const total = parent.reduce((acc, p, x) => acc + (x >= 1 && p === x ? size[x] : 0), 0);
				expect(total).toBe(n);
				for (const d of depths(parent)) expect(d).toBeLessThanOrEqual(lg(n));
				for (let x = 1; x <= n; x++) expect(parent[root(x)]).toBe(root(x));
				for (let x = 1; x <= n; x++) expect(parent[x]).toBeGreaterThanOrEqual(1);
			}
		}
	});

	it('worked example numbers printed on the page', () => {
		const s = exampleSteps();
		const w = workedSteps();
		expect(s.length).toBe(19);
		const at = (k: keyof typeof w) => s[w[k]].state;
		const p1 = (k: keyof typeof w) => at(k).parent.slice(1); // parent[1..9]
		expect(EXAMPLE.ops.map((o) => `${o.a}-${o.b}`).join(' ')).toBe('1-2 3-4 1-3 5-6 7-8 5-7 4-8 6-2 9-6');
		expect(p1('tie')).toEqual([1, 1, 1, 3, 5, 6, 7, 8, 9]);
		expect(at('tie').size[1]).toBe(4);
		expect(at('tie').size[3]).toBe(2);
		expect(depths(at('tie').parent)[4]).toBe(2);
		expect(p1('twoTrees')).toEqual([1, 1, 1, 3, 5, 5, 5, 7, 9]);
		expect(at('twoTrees').components).toBe(3);
		expect(s[w.walk4].args?.path).toBe('4 → 3 → 1');
		expect(p1('compress4')).toEqual([1, 1, 1, 1, 5, 5, 5, 7, 9]);
		expect(p1('join')).toEqual([1, 1, 1, 1, 1, 5, 5, 5, 9]);
		expect(at('join').size[1]).toBe(8);
		expect(Math.max(...depths(at('join').parent))).toBe(2);
		expect(at('join').components).toBe(2);
		expect(at('reject').parent[6]).toBe(1);
		expect(at('reject').components).toBe(2);
		expect(at('swap').parent[9]).toBe(1);
		expect(at('swap').size[1]).toBe(9);
		expect(asRoadConstruction().input).toEqual(['9 9', '1 2', '3 4', '1 3', '5 6', '7 8', '5 7', '4 8', '6 2', '9 6']);
		expect(asRoadConstruction().output).toEqual(['8 2', '7 2', '6 4', '5 4', '4 4', '3 4', '2 8', '2 8', '1 9']);
		expect(EXAMPLE.ops.length).toBe(9);
	});

	it('guided exercise answers', () => {
		const star = collect(dsuSteps({ n: 6, ops: parseOps('1-2 2-3 3-4 4-5 5-6', 6)! })).at(-1)!.state;
		expect(star.parent.slice(1)).toEqual([1, 1, 1, 1, 1, 1]);
		const deep = collect(dsuSteps({ n: 8, ops: parseOps('1-2 3-4 5-6 7-8 1-3 5-7 1-5 ?8-2', 8)! }));
		const before = deep.find((x) => x.msg === 'walk' && x.args?.op === 'same(8, 2)')!;
		expect(depths(before.state.parent)[8]).toBe(3);
		expect(before.args?.path).toBe('8 → 7 → 5 → 1');
		expect(deep.at(-1)!.state.parent[8]).toBe(1);
		expect(deep.at(-1)!.state.parent[7]).toBe(1);
		expect(deep.some((x) => x.msg === 'sameYes')).toBe(true);
	});

	it('counterexample and scaling numbers', () => {
		const c = linkElementsCounterexample('en');
		expect(c.okParent).toEqual([1, 1, 1]);
		expect(c.badParent).toEqual([3, 2, 3]);
		expect(c.findBad).toEqual([3, 2, 3]);
		expect(naiveChainCost(5)).toEqual({ linkHops: 0, findHops: 10, depth1: 4 });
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
		// parity DSU on the triangle 1-2, 2-3, 3-1 (elements 1..3, index 0 unused)
		const par = [0, 1, 2, 3];
		const d = [0, 0, 0, 0];
		const sz = [0, 1, 1, 1];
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
		expect(add(1, 2)).toBe(true);
		expect(add(2, 3)).toBe(true);
		expect([pf(1)[0], pf(2)[1], pf(3)[1]]).toEqual([1, 1, 0]);
		expect(add(3, 1)).toBe(false);
		// next free position: positions 1..5 plus the sentinel 6 (n + 2 cells), delete 2 and 3 -> find(2) = 4
		const nxt = [0, 1, 2, 3, 4, 5, 6];
		const nf = (x: number): number => (nxt[x] === x ? x : (nxt[x] = nf(nxt[x])));
		nxt[2] = 3;
		nxt[3] = 4;
		expect(nf(2)).toBe(4);
		// root metadata: values 5 3 8 on elements 1 2 3, unite(1,2), unite(2,3) -> sum 16, min 3 at the root 1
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
		expect(rc.bytes).toBe(800008);
		expect(rc.percentOfLimit).toBeLessThan(0.31);
		expect(rc.percentOfLimit).toBeGreaterThan(0.29);
		expect(rc.depth).toBe(16);
		expect(rc.calls).toBe(17);
		expect(scaleNumbers(10_000_000).bytes).toBe(80000008);
		expect(scaleNumbers(1_000_000).calls).toBe(20);
	});
});
