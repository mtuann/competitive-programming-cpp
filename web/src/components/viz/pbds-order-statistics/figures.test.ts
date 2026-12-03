import { describe, expect, test } from 'vitest';
import { collect } from '../kit/types';
import { seeded, randInt } from '../kit/stepper/rng';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { buildTree, findByOrder, LINES, orderOfKey, osDemo, OS_EXAMPLE } from './os-tree';
import { josephus, salaryExample, glibcChunk, ordersetMemory, pairMemory, pbdsNodeBytes, scaleRows, setNodeBytes, workedSteps } from './figures';

describe('order statistics demo', () => {
	test('engine contract', () => {
		checkDemoContract(expect, osDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, osDemo, [
			{ keys: '', k: '0', x: '1' },
			{ keys: '1 2 3', k: '-1', x: '1' },
			{ keys: '1 2 3', k: '1', x: '' },
			{ keys: '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16', k: '1', x: '1' },
			{ keys: '1 200', k: '1', x: '1' },
		]);
	});
	test('every code line is found', () => {
		for (const [k, v] of Object.entries(LINES)) expect(v, k).toBeGreaterThan(0);
	});
	test('descents vs brute force on random sets', () => {
		const rnd = seeded(7);
		for (let round = 0; round < 500; round += 1) {
			const n = randInt(rnd, 1, 15);
			const s = new Set<number>();
			while (s.size < n) s.add(randInt(rnd, -20, 20));
			const keys = [...s].sort((a, b) => a - b);
			const t = buildTree(n);
			for (let k = 0; k <= n + 1; k += 1) {
				const r = findByOrder(keys, k);
				expect(r.ans).toBe(k < n ? k : -1);
				expect(r.path.length).toBeLessThanOrEqual(t.height);
			}
			for (let x = -22; x <= 22; x += 1) expect(orderOfKey(keys, x).ord).toBe(keys.filter((y) => y < x).length);
		}
	});
});

describe('page numbers', () => {
	test('worked example', () => {
		const { keys, k, x } = OS_EXAMPLE;
		expect(keys).toEqual([11, 20, 29, 32, 41, 50, 65, 72, 91, 99]);
		const t = buildTree(keys.length);
		expect(keys[t.root]).toBe(41);
		expect(t.size[t.root]).toBe(10);
		expect(t.size[t.left[t.root]]).toBe(4); // 20's subtree: 11 20 29 32
		expect(keys[t.right[t.root]]).toBe(72);
		expect(t.size[t.right[t.root]]).toBe(5);
		expect(t.size[t.left[t.right[t.root]]]).toBe(2); // 50's subtree: 50 65
		expect(t.height).toBe(4);
		const f = findByOrder(keys, k);
		expect(keys[f.ans]).toBe(50);
		expect(f.path.map((v) => keys[v])).toEqual([41, 72, 50]);
		const o = orderOfKey(keys, x);
		expect(o.ord).toBe(7);
		expect(o.path.map((v) => keys[v])).toEqual([41, 72, 50, 65]);
		// after erase(50): rank 5 is 65, order_of_key(70) = 6 (checked in pbds-ordered-set.test.cpp too)
		const k2 = keys.filter((y) => y !== 50);
		expect(k2[5]).toBe(65);
		expect(k2.filter((y) => y < 70).length).toBe(6);
		// 1-based K 6 in ORDERSET = find_by_order(5)
		expect(keys[6 - 1]).toBe(50);
		const w = workedSteps();
		const steps = collect(osDemo.run(OS_EXAMPLE, 'en'));
		expect(w.count).toBe(steps.length);
		expect(steps[w.fboRight].vars).toMatchObject({ k: 0, L: 4, key: 41 });
		expect(steps[w.fboLeft].vars).toMatchObject({ k: 0, L: 2, key: 72 });
		expect(steps[w.fboHit].vars).toMatchObject({ k: 0, L: 0, key: 50 });
		expect(steps[w.ookRight].vars).toMatchObject({ ord: 5, key: 41 });
		expect(steps[w.ookLeft].vars).toMatchObject({ ord: 5, key: 72 });
		expect(steps[w.ookDone].vars).toMatchObject({ ord: 7 });
		// less_equal trick (measured with GCC, asserted here as the page's numbers): {2, 5, 5, 5, 7}
		const ms = [2, 5, 5, 5, 7];
		expect(ms.filter((y) => y < 5).length).toBe(1); // order_of_key(5) still counts < 5
		expect(ms.filter((y) => y <= 5).length).toBe(4);
	});
	test('memory', () => {
		expect(pbdsNodeBytes(4, 4)).toBe(40);
		expect(pbdsNodeBytes(4, 4, true)).toBe(48);
		expect(pbdsNodeBytes(8, 4)).toBe(48);
		expect(pbdsNodeBytes(8, 8)).toBe(48);
		expect(pbdsNodeBytes(8, 4, true)).toBe(56);
		expect(setNodeBytes(4)).toBe(40);
		expect(setNodeBytes(8)).toBe(40);
		expect(glibcChunk(40)).toBe(48);
		expect(glibcChunk(48)).toBe(64);
		const m = ordersetMemory();
		expect(m).toMatchObject({ keys: 200000, node: 40, node16: 48, chunk: 48, setNode: 40 });
		expect(m.mb).toBeCloseTo(9.6, 5);
		const p = pairMemory();
		expect(p).toMatchObject({ node: 48, node16: 56, chunk: 64 });
		expect(p.mb2e5).toBeCloseTo(12.8, 5);
		expect(p.mb1e6).toBeCloseTo(64, 5);
	});
	test('variants', () => {
		expect(josephus(7, 2)).toEqual({ order: [3, 6, 2, 7, 5, 1, 4], ranks: [2, 4, 1, 3, 2, 0, 0] });
		expect(salaryExample()).toEqual({ before: 3, after: 3 });
	});
	test('scale table', () => {
		const r = scaleRows();
		expect(r.map((x) => x.vectorMoves)).toEqual([2.5e7, 2.5e9, 1e10, 2.5e11]);
		expect(r.map((x) => x.treeVisits)).toEqual([140000, 1700000, 3600000, 20000000]);
	});
});
