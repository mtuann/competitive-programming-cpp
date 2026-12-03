import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { bruteAnswers, L, parseInput, pdsDemo, type PdsInput } from './model';
import { EXAMPLE, frames, kthTable, resultOf, runPds } from './figures';

describe('persistent segment tree visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, pdsDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, pdsDemo, [
			{ a: '1', ops: '2 1 1 1' },
			{ a: '1 2 3 4 5 6 7', ops: '2 1 1 1' },
			{ a: '1 22', ops: '2 1 1 1' },
			{ a: '1 2', ops: '' },
			{ a: '1 2', ops: '2 2 1 1' },
			{ a: '1 2', ops: '2 1 2 1' },
			{ a: '1 2', ops: '1 1 3 1' },
			{ a: '1 2', ops: '1 1 1 10' },
			{ a: '1 2', ops: '1 1 1 1; 1 1 1 1; 1 1 1 1; 1 1 1 1; 1 1 1 1' },
			{ a: '1 2', ops: '4 1' },
			{ a: '1 2', ops: '3 1 2' },
		]);
		expect(missingMessages(runPds(), pdsDemo.messages)).toEqual([]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
		expect(L.copy).toBeGreaterThan(L.share);
	});

	it('answers agree with a brute force; new nodes per update = depth of the leaf', () => {
		const rnd = seeded(7);
		for (let round = 0; round < 400; round += 1) {
			const input = pdsDemo.random(rnd);
			const r = resultOf(input);
			expect(r.answers, JSON.stringify(input)).toEqual(bruteAnswers(input));
			const n = input.a.length;
			const depth = (pos: number) => {
				let tl = 1;
				let tr = n;
				let d = 1;
				while (tl < tr) {
					const tm = Math.floor((tl + tr) / 2);
					if (pos <= tm) tr = tm;
					else tl = tm + 1;
					d += 1;
				}
				return d;
			};
			const ups = input.ops.filter((o) => o.t === 1) as { pos: number }[];
			expect(r.perUpdate).toEqual(ups.map((o) => depth(o.pos)));
			expect(r.nodes).toBe(2 * n - 1 + r.perUpdate.reduce((s, x) => s + x, 0));
		}
	});

	it('the worked example prints these numbers', () => {
		const st = runPds();
		const f = frames();
		expect(f.count).toBeLessThanOrEqual(80);
		expect(st[f.built].args).toMatchObject({ cnt: 9, root: 9, sum: 13 });
		expect(st[f.copied].args).toMatchObject({ k: 1, m: 2, root: 9 });
		expect(st[f.leaf].args).toMatchObject({ id: 10, old: 2, oldv: 3, x: 5, pos: 2 });
		const copies = st.filter((s) => s.msg === 'copyNode').map((s) => s.args);
		expect(copies).toEqual([
			{ id: 11, tl: 1, tr: 2, child: 10, shared: 1, sum: 7 },
			{ id: 12, tl: 1, tr: 3, child: 11, shared: 4, sum: 8 },
			{ id: 13, tl: 1, tr: 5, child: 12, shared: 8, sum: 15 },
		]);
		expect(st[f.root].args).toMatchObject({ k: 2, root: 13, cnt: 4, old: 9 });
		expect(resultOf(EXAMPLE)).toEqual({ answers: [13, 13, 13, 15], nodes: 13, perUpdate: [4] });
		// build ids: leaves 1 2 [1,2]=3 ... root 9; [4,5] = 8 with sum 7; [1,3] = 5 with sum 6
		const built = st[f.built].state.nodes;
		expect(built.map((x) => [x.id, x.label])).toEqual([
			[1, 2], [2, 3], [3, 5], [4, 1], [5, 6], [6, 2], [7, 5], [8, 7], [9, 13],
		]);
		// the sample's queries cover [1, 5]: one node each, the root of the version
		const used = (i: number) => st[i].state.nodes.filter((x) => x.mark === 'done').map((x) => x.id);
		expect(used(f.query1)).toEqual([9]);
		expect(used(f.query2)).toEqual([13]);
		// a partial query on array 2 after the update: [2, 4] uses #10 (a[2] = 5), #4 (a[3] = 1), #6 (a[4] = 2)
		const part = runPds({ a: EXAMPLE.a, ops: [{ t: 3, k: 1 }, { t: 1, k: 2, pos: 2, x: 5 }, { t: 2, k: 2, l: 2, r: 4 }] });
		const q = part.find((s) => s.msg === 'query')!;
		expect(q.args?.ans).toBe(8);
		expect(q.state.nodes.filter((x) => x.mark === 'done').map((x) => x.id)).toEqual([4, 6, 10]);
	});

	it('guided exercise answers', () => {
		// 2: "1 2 3 5" after a copy creates 3 nodes ([1,5], [1,3], [3,3])
		expect(resultOf({ a: EXAMPLE.a, ops: [{ t: 3, k: 1 }, { t: 1, k: 2, pos: 3, x: 5 }] }).perUpdate).toEqual([3]);
		// 4: updating array 1 with no copy leaves the old path #9 #5 #3 #2 unreachable
		const st = runPds({ a: EXAMPLE.a, ops: [{ t: 1, k: 1, pos: 2, x: 5 }, { t: 2, k: 1, l: 1, r: 5 }] });
		const last = st[st.length - 1].state;
		expect(last.nodes.filter((x) => x.mark === 'muted').map((x) => x.id)).toEqual([2, 3, 5, 9]);
		// 5: two copies, position 1 set in arrays 2 and 3: three leaves over [1, 1]
		const r5 = resultOf({ a: EXAMPLE.a, ops: [{ t: 3, k: 1 }, { t: 3, k: 1 }, { t: 1, k: 2, pos: 1, x: 7 }, { t: 1, k: 3, pos: 1, x: 8 }] });
		expect(r5.nodes).toBe(9 + 4 + 4);
	});

	it('parse accepts the formatted example and a CSES-like text', () => {
		expect(parseInput('2 3 1 2 5', '3 1; 2 1 1 5; 2 2 1 5; 1 2 2 5; 2 1 1 5; 2 2 1 5')).toEqual(EXAMPLE);
	});

	it('k-th smallest table', () => {
		const t = kthTable();
		expect(t.vals).toEqual([1, 3, 4, 5]);
		expect(t.rank).toEqual([4, 1, 3, 1, 2]);
		expect(t.prefix[5]).toEqual([2, 1, 1, 1]);
		expect(t.prefix[1]).toEqual([0, 0, 0, 1]);
		expect(t.range(2, 5)).toEqual([2, 1, 1, 0]);
		const d = t.descent(2, 5, 3);
		expect(d.path).toEqual([
			{ tl: 1, tr: 4, left: 3, k: 3, go: 'left' },
			{ tl: 1, tr: 2, left: 2, k: 3, go: 'right' },
		]);
		expect(d.value).toBe(3);
		// brute force over all ranges
		const a = [5, 1, 4, 1, 3];
		for (let l = 1; l <= 5; l += 1)
			for (let r = l; r <= 5; r += 1) {
				const s = a.slice(l - 1, r).sort((x, y) => x - y);
				for (let k = 1; k <= s.length; k += 1) expect(t.descent(l, r, k).value).toBe(s[k - 1]);
			}
	});
});

export type { PdsInput };
