import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { L, splayDemo, type SplayInput } from './splay';
import { COST_NS, frames, pathFigure, runSplay, sequentialCost } from './figures';

describe('splay sequence visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, splayDemo, { minSteps: 8, maxSteps: 200 });
		checkErrors(expect, splayDemo, [
			{ n: '0', ops: '1-1' },
			{ n: '13', ops: '1-1' },
			{ n: 'x', ops: '1-1' },
			{ n: '5', ops: '' },
			{ n: '5', ops: '3-2' },
			{ n: '5', ops: '1-6' },
			{ n: '5', ops: '?0' },
			{ n: '5', ops: '1-2 1-2 1-2 1-2 1-2 1-2 1-2' },
			{ n: '5', ops: 'a' },
		]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('agrees with an array and std::reverse', () => {
		const rnd = seeded(4);
		for (let round = 0; round < 400; round += 1) {
			const input = splayDemo.random(rnd);
			const st = runSplay(input);
			const res = st[st.length - 1].state.result!;
			const a = Array.from({ length: input.n }, (_, i) => i + 1);
			const reads: number[] = [];
			for (const o of input.ops) {
				if (o.r) {
					const mid = a.slice(o.l - 1, o.r).reverse();
					a.splice(o.l - 1, mid.length, ...mid);
				} else reads.push(a[o.l - 1]);
			}
			expect(res.seq, JSON.stringify(input)).toEqual(a);
			expect(res.reads).toEqual(reads);
			expect(res.zig + 2 * (res.zigzig + res.zigzag)).toBe(res.rotations);
		}
	});

	it('the worked example prints these numbers', () => {
		const f = frames();
		const st = runSplay();
		expect(st[f.zigzig].args).toMatchObject({ x: '⟨', p: '1', side: 'left' });
		expect(st[f.zigzag].args).toMatchObject({ x: '4', p: '5', side: 'left' });
		expect(st[f.zig].args).toMatchObject({ x: '4', p: '1', side: 'right' });
		expect(st[f.tagged].args).toMatchObject({ y: '4', l: 1, r: 3 });
		const res = st[f.last].state.result!;
		expect(res.seq).toEqual([4, 3, 2, 1, 5]);
		expect([res.rotations, res.zigzig, res.zigzag, res.zig]).toEqual([6, 1, 1, 2]);
		// depth of the tree (stats[2]) before and after the first splay
		expect(st[f.start].state.stats[2].value).toBe(3);
		expect(st[f.afterZigzig].state.stats[2].value).toBe(5);
	});

	it('path figure and cost table', () => {
		expect(pathFigure('en').heights).toEqual([7, 5, 7]);
		expect(COST_NS.map((n) => sequentialCost(n, 2, 'splay').perPass)).toEqual([
			[4374, 4374],
			[44112, 44112],
		]);
		expect(COST_NS.map((n) => sequentialCost(n, 2, 'mtr').perPass)).toEqual([
			[500499, 500499],
			[50004999, 50004999],
		]);
		// both rules end every pass with a path (so every pass costs the same)
		expect(COST_NS.map((n) => [sequentialCost(n, 1, 'splay').height, sequentialCost(n, 1, 'mtr').height])).toEqual([
			[1000, 1000],
			[10000, 10000],
		]);
	});
	it('the guided exercise hints print these numbers', () => {
		const run = (n: string, ops: string) => {
			const p = splayDemo.parse({ n, ops });
			if (!p.ok) throw new Error(`bad input ${n} ${ops}`);
			return runSplay(p.value as SplayInput);
		};
		const steps = (st: ReturnType<typeof runSplay>) => st.filter((s) => ['zig', 'zigzig', 'zigzag'].includes(s.msg)).map((s) => s.msg);
		const res = (st: ReturnType<typeof runSplay>) => st[st.length - 1].state.result!;
		// 1: n = 7, 1-7: three zig-zigs (one for the left sentinel, two for the right one), 6 rotations
		let st = run('7', '1-7');
		expect(steps(st)).toEqual(['zigzig', 'zigzig', 'zigzig']);
		expect(res(st).rotations).toBe(6);
		expect(res(st).seq).toEqual([7, 6, 5, 4, 3, 2, 1]);
		// 2: n = 5, 2-4 2-4: the second operation needs no rotation
		st = run('5', '2-4 2-4');
		const firstDone = st.findIndex((s) => s.msg === 'opDone');
		expect(st[firstDone].state.stats[1].value).toBe(res(st).rotations);
		expect(res(st).seq).toEqual([1, 2, 3, 4, 5]);
		// 3: n = 6, 2-5 ?3: reads 4, three pushes (5, 3, 4), then two zig-zags
		st = run('6', '2-5 ?3');
		expect(res(st).reads).toEqual([4]);
		expect(st.filter((s) => s.msg === 'kthPush').map((s) => s.args!.v)).toEqual(['5', '3', '4']);
		expect(steps(st).slice(-2)).toEqual(['zigzag', 'zigzag']);
		// 4: n = 8, five sequential reads: 8 rotations
		st = run('8', '?1 ?2 ?3 ?4 ?5');
		expect(steps(st)).toEqual(['zig', 'zigzag', 'zigzag', 'zig', 'zigzag']);
		expect(res(st).rotations).toBe(8);
		// 5: n = 10, ?10: one zig-zig, height 4 -> 6
		st = run('10', '?10');
		expect(steps(st)).toEqual(['zigzig']);
		expect(st[0].state.stats[2].value).toBe(4);
		expect(st[st.length - 1].state.stats[2].value).toBe(6);
	});
});
