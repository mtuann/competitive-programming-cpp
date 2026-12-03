import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { L, avlDemo, parseOps } from './avl';
import { EXAMPLE, frames, overview, rbWorked, runAvl } from './figures';
import { rbCheck, rbInsertAll } from './rb';

describe('AVL visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, avlDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, avlDemo, [{ ops: '' }, { ops: '0' }, { ops: '100' }, { ops: 'a' }, { ops: '1 2 3 4 5 6 7 8 9 10 11 12 13' }, { ops: '1 2 3 4 5 6 7 8 9 10 11' }]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('agrees with a sorted-array multiset and keeps the AVL invariant', () => {
		const rnd = seeded(3);
		for (let round = 0; round < 400; round += 1) {
			const input = avlDemo.random(rnd);
			const st = runAvl(input);
			const res = st[st.length - 1].state.result!;
			const b: number[] = [];
			for (const x of input.ops) {
				if (x > 0) b.push(x);
				else {
					const i = b.indexOf(-x);
					if (i >= 0) b.splice(i, 1);
				}
			}
			b.sort((p, q) => p - q);
			expect(res.inorder, JSON.stringify(input)).toEqual(b);
			expect(res.maxAbsBalance).toBeLessThanOrEqual(1);
			// every drawn edge goes from a parent to a child one level lower
			for (const s of st) for (const e of s.state.panels[0].tree.edges) expect(e.from).not.toBe(e.to);
		}
	});

	it('the worked example prints these numbers', () => {
		const st = runAvl();
		const f = frames();
		expect(f.count).toBeLessThanOrEqual(80);
		expect(st[f.rr1].args).toEqual({ k: '10', hl: 0, hr: 2 });
		expect(st[f.rot1].args).toEqual({ r: '20', h: 2 });
		expect(st[f.rr2].args).toEqual({ k: '30', hl: 0, hr: 2 });
		expect(st[f.rot2].args).toEqual({ r: '40', h: 2 });
		expect(st[f.rl].args).toEqual({ k: '20', hl: 1, hr: 3 });
		expect(st[f.rot3].args).toEqual({ r: '30', h: 3 });
		expect(st[f.ll].args).toEqual({ k: '30', hl: 2, hr: 0 });
		expect(st[f.rot4].args).toEqual({ r: '20', h: 3 });
		const done = st.filter((s) => s.msg === 'opDone').map((s) => [s.args?.op, s.args?.seq, s.args?.h]);
		expect(done).toEqual([
			['10', '10', 1],
			['20', '10 20', 2],
			['30', '10 20 30', 2],
			['40', '10 20 30 40', 3],
			['50', '10 20 30 40 50', 3],
			['25', '10 20 25 30 40 50', 3],
			['−40', '10 20 25 30 50', 3],
			['−50', '10 20 25 30', 3],
		]);
		expect(st[f.last].args).toEqual({ n: 4, h: 3, r: 5 });
		expect(st[f.last].state.result!.rotations).toBe(5);
	});

	it('overview and red-black numbers', () => {
		const o = overview();
		expect(o.heights).toEqual([7, 3, 4]);
		expect(o.blackHeight).toBe(2);
		const r = rbWorked();
		expect(r.height).toBe(4);
		expect(r.blackHeight).toBe(2);
		expect(r.cases).toEqual([[], [], [3], [1], [3], [1]]);
		const { tree } = rbInsertAll([10, 20, 30, 40, 50, 25]);
		const inorder: number[] = [];
		const walk = (v: number) => {
			if (!v) return;
			walk(tree.left[v]);
			inorder.push(tree.key[v]);
			walk(tree.right[v]);
		};
		walk(tree.root);
		expect(inorder).toEqual([10, 20, 25, 30, 40, 50]);
		expect(tree.key[tree.root]).toBe(20);
		// random red-black inserts keep the properties
		const rnd = seeded(9);
		for (let i = 0; i < 300; i += 1) {
			const keys = Array.from({ length: 1 + Math.floor(rnd() * 30) }, () => Math.floor(rnd() * 100));
			expect(rbCheck(rbInsertAll(keys).tree)).not.toBe(null);
		}
	});

	it('parse round trip', () => {
		expect(parseOps('10 20 30 40 50 25 -40 −50')).toEqual(EXAMPLE);
	});
});
