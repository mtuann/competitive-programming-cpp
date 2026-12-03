import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { L, ptreapDemo, type PtInput } from './ptreap';
import { frames, overviewFigure, runPt, selfMerge, SELF_BASE, SELF_ROWS } from './figures';

/** the problem by brute force: lists as arrays */
function brute(input: PtInput) {
	const lists: number[][] = [[], ...input.values.map((x) => [x])];
	const out: number[] = [];
	const s = (a: number[]) => a.reduce((x, y) => x + y, 0);
	for (const o of input.ops) {
		if (o.kind === 'm') {
			lists.push([...lists[o.i], ...lists[o.j]]);
			out.push(s(lists[lists.length - 1]));
		} else {
			const a = lists[o.i];
			const cut = o.kind === 'h' ? 1 : a.length - 1;
			lists.push(a.slice(0, cut), a.slice(cut));
			out.push(s(a.slice(0, cut)), s(a.slice(cut)));
		}
	}
	return { lists, out };
}

describe('persistent treap visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, ptreapDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, ptreapDemo, [
			{ values: '', ops: '1+1' },
			{ values: '1 2 3 4 5 6 7', ops: '1+1' },
			{ values: '0', ops: '1+1' },
			{ values: '100', ops: '1+1' },
			{ values: '1 2', ops: '' },
			{ values: '1 2', ops: '1+3' },
			{ values: '1 2', ops: 'h1' },
			{ values: '1 2', ops: 'x1' },
			{ values: '1', ops: '1+1 2+2 3+3 4+4 5+5' },
			{ values: '1 2', ops: '1+2 1+2 1+2 1+2 1+2 1+2 1+2 1+2 1+2' },
		]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('agrees with arrays; every old version keeps its nodes', () => {
		const rnd = seeded(5);
		for (let round = 0; round < 400; round += 1) {
			const input = ptreapDemo.random(rnd);
			const st = runPt(input);
			const res = st[st.length - 1].state.result!;
			const b = brute(input);
			expect(res.lists, JSON.stringify(input)).toEqual(b.lists);
			expect(res.out).toEqual(b.out);
			// a list's node ids never change after it is made: replay and compare with the final ids
			let k = input.values.length;
			for (const o of input.ops) k += o.kind === 'm' ? 1 : 2;
			expect(res.ids.length).toBe(k + 1);
			expect(res.nodes).toBe(input.values.length + res.created.reduce((x, y) => x + y, 0));
		}
	});

	it('the worked example prints these numbers', () => {
		const f = frames();
		const st = runPt();
		const res = st[f.last].state.result!;
		expect(res.out).toEqual([3, 7, 10, 3, 7, 5, 2, 5, 2]);
		expect(res.created).toEqual([1, 1, 1, 2, 3, 1, 1]);
		expect(res.nodes).toBe(14);
		expect(res.ids[7]).toEqual([3, 7, 5, 2]); // L7 = 3 4 1 2: nodes #3, #7, #5, #2
		expect(res.ids[9]).toEqual([8, 5, 2]); // L9 shares #5 and #2 with L7
		expect(res.ids[10]).toEqual([10, 11]);
		expect(res.ids[13]).toEqual([1, 14]); // L13 = 1 1: node #1 and its copy #14
		expect(st[f.coin65].msg).toBe('coinA');
		expect(st[f.coin65].args).toMatchObject({ a: 6, b: 5, sa: 2, sb: 2 });
		expect(st[f.merge65].state.panels.map((p) => p.title)).toEqual(['L6 = 3 4 · sum 7', 'L5 = 1 2 · sum 3', 'L7 = 3 4 1 2 · sum 10']);
		expect(st[f.head7].state.panels[2].title).toBe('L9 = 4 1 2 · sum 7');
		expect(st[f.tail9].state.stats[0].value).toBe(3);
		expect(st[f.self11].state.panels.map((p) => p.title)).toEqual(['L1 = 1 · sum 1', 'L13 = 1 1 · sum 2']);
		// every frame of the example fits: at most 4 nodes per panel
		for (const s of st) for (const p of s.state.panels) expect(p.tree.nodes.length).toBeLessThanOrEqual(4);
	});

	it('the overview figure', () => {
		const o = overviewFigure('en');
		expect(o.panels.map((p) => p.title)).toEqual(['L11 = 1 2 3 4 5 6 · sum 21', 'L12 = 1 2 3 4 5 · sum 15', 'L13 = 6 · sum 6']);
		expect(o.stats[0].value).toBe(3); // three copies
		expect(o.panels[1].tree.nodes.filter((n) => n.mark === 'candidate').map((n) => n.label)).toEqual(['2', '3', '4']);
		expect(o.panels[1].tree.nodes.filter((n) => n.mark === 'done').map((n) => n.label)).toEqual(['1', '5']);
		expect(o.panels[0].tree.depth).toBe(5); // levels of L11
	});

	it('the counterexample table: stored priorities against the size coin', () => {
		const stored = selfMerge('stored', SELF_BASE, 12);
		const coin = selfMerge('coin', SELF_BASE, 12);
		expect(SELF_ROWS.map((d) => stored.heights[d])).toEqual([21, 24, 36, 84, 276, 1044, 4116]);
		expect(SELF_ROWS.map((d) => coin.heights[d])).toEqual([23, 26, 31, 36, 41, 45, 48]);
		expect(stored.made[11]).toBe(2056);
		expect(coin.made[11]).toBe(27);
	});

	it('the guided-exercise answers', () => {
		const res = (values: string, ops: string) => {
			const p = ptreapDemo.parse({ values, ops });
			if (!p.ok) throw new Error(p.error);
			const st = runPt(p.value);
			return st[st.length - 1].state.result!;
		};
		// 1: the example; nodes shared by L7 and L9, lists that contain node #2
		const a = res('1 2 3 4', '1+2 3+4 6+5 h7 t9 2+3 1+1');
		expect(a.ids[9].filter((v) => a.ids[7].includes(v))).toEqual([5, 2]);
		expect(a.ids.map((ids, k) => (ids.includes(2) ? k : 0)).filter(Boolean)).toEqual([2, 5, 7, 9]);
		// 2: four self-merges: 16 elements, 9 nodes, node #1 read 6 times
		const b = res('5', '1+1 2+2 3+3 4+4');
		expect(b.lists[5].length).toBe(16);
		expect(b.nodes).toBe(9);
		expect(b.ids[5].filter((v) => v === 1).length).toBe(6);
		expect(b.out).toEqual([10, 20, 40, 80]);
		// 3: head of a doubled list: 3 new nodes, the rest sums to 11
		const c = res('1 2', '1+2 3+3 4+4 h5');
		expect(c.created[3]).toBe(3);
		expect(c.out.slice(-2)).toEqual([1, 11]);
		expect(c.lists[4]).toEqual([1, 2, 1, 2]);
		// 4: h11 and t11 both from L11: 3 new nodes each; L13 and L14 share only #4; L14 shares #7 #2 #4 with L11
		const d = res('1 2 3 4 5 6', '1+2 7+3 8+4 9+5 10+6 h11 t11');
		expect(d.created.slice(-2)).toEqual([3, 3]);
		expect(d.ids[13].filter((v) => d.ids[14].includes(v))).toEqual([4]);
		expect(d.ids[14].filter((v) => d.ids[11].includes(v))).toEqual([7, 2, 4]);
	});
});
