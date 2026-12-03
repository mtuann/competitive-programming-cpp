import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { children, heavyChildren, parseInput, SACK, sackDemo, STL, stlDemo, type DotInput } from './model';
import { COST_ROWS, EXAMPLE, frames, moveCount, pathInput, resultOf, runSack, runStl } from './figures';

/** Brute force: distinct colors of every subtree. */
function brute(input: DotInput) {
	const n = input.parent.length - 1;
	const ch = children(input.parent);
	const out = [0];
	for (let u = 1; u <= n; u += 1) {
		const seen = new Set<number>();
		const st = [u];
		while (st.length) {
			const x = st.pop()!;
			seen.add(input.color[x]);
			st.push(...ch[x]);
		}
		out.push(seen.size);
	}
	return out;
}

const badInputs = [
	{ tree: '0', color: '1' },
	{ tree: '1 1', color: '1 1' },
	{ tree: '0 3 2', color: '1 1 1' },
	{ tree: '0 1 9', color: '1 1 1' },
	{ tree: '0 1 1 1 1 1 1 1 1 1 1', color: '1 1 1 1 1 1 1 1 1 1 1' },
	{ tree: 'x', color: '1' },
	{ tree: '0 1 1', color: '1 1' },
	{ tree: '0 1 1', color: '1 0 1' },
	{ tree: '0 1 1', color: '1 a 1' },
];

describe('dsu on tree visualizer models', () => {
	it('engine contracts', () => {
		checkDemoContract(expect, stlDemo, { minSteps: 6, maxSteps: 120 });
		checkDemoContract(expect, sackDemo, { minSteps: 6, maxSteps: 120 });
		checkErrors(expect, stlDemo, badInputs);
		checkErrors(expect, sackDemo, badInputs);
		const star: DotInput = { parent: [0, 0, 1, 1, 1], color: [0, 1, 2, 1, 2] };
		expect(missingMessages(runSack(star), sackDemo.messages)).toEqual([]);
		expect(missingMessages(runStl(star), stlDemo.messages)).toEqual([]);
	});

	it('code panel lines exist in the templates', () => {
		for (const [k, v] of Object.entries({ ...STL, ...SACK })) expect(v, k).toBeGreaterThan(0);
	});

	it('both versions agree with a brute force on random trees', () => {
		const rnd = seeded(11);
		for (let round = 0; round < 300; round += 1) {
			const input = stlDemo.random(rnd);
			const want = brute(input);
			expect(resultOf(input, 'stl').ans, JSON.stringify(input)).toEqual(want);
			expect(resultOf(input, 'sack').ans, JSON.stringify(input)).toEqual(want);
		}
	});

	it('sack re-adds each vertex once per light edge above it', () => {
		const rnd = seeded(5);
		for (let round = 0; round < 200; round += 1) {
			const input = sackDemo.random(rnd);
			const n = input.parent.length - 1;
			const { heavy } = heavyChildren(input.parent);
			let light = 0;
			for (let v = 2; v <= n; v += 1) for (let x = v; x !== 1; x = input.parent[x]) if (heavy[input.parent[x]] !== x) light += 1;
			const r = resultOf(input, 'sack');
			expect(r.adds).toBe(n + light);
			expect(r.removes!).toBeLessThanOrEqual(r.adds!);
			expect(light).toBeLessThanOrEqual(n * Math.floor(Math.log2(n)));
		}
	});

	it('worked example numbers printed on the page (same as the C++ demo on kit edge case 8)', () => {
		const want = [0, 3, 3, 2, 3, 1, 1, 1, 1];
		expect(brute(EXAMPLE)).toEqual(want);
		const s = resultOf(EXAMPLE, 'stl');
		expect(s.ans).toEqual(want);
		expect(s.moves).toBe(8);
		expect(moveCount(EXAMPLE.parent, EXAMPLE.color, false)).toBe(12);
		const k = resultOf(EXAMPLE, 'sack');
		expect(k.ans).toEqual(want);
		expect(k.heavy!.slice(1)).toEqual([2, 4, 8, 7, 0, 0, 0, 0]);
		expect([k.adds, k.removes]).toEqual([12, 4]);
		expect(heavyChildren(EXAMPLE.parent).ver).toEqual([1, 2, 4, 7, 6, 5, 3, 8]);
		const f = frames();
		const stl = runStl();
		expect(stl[0].args).toMatchObject({ order: '1 2 3 4 5 8 6 7' });
		expect(stl[f.swap2].args).toMatchObject({ su: 1, sv: 3, set: '{ 1, 2, 3 }', old: '{ 2 }' });
		expect(stl[f.pour2].args).toMatchObject({ small: '{ 2 }', moved: 1, fresh: '–', set: '{ 1, 2, 3 }' });
		expect(stl[f.answer1].args).toMatchObject({ a: 3, set: '{ 1, 2, 3 }' });
		expect(stl.filter((x) => x.msg === 'swap').map((x) => x.args!.u)).toEqual([2, 1]);
		const sack = runSack();
		expect(sack[0].args).toMatchObject({ heavy: '1→2, 2→4, 3→8, 4→7', ver: '1 2 4 7 6 5 3 8' });
		expect(sack[f.sackLight4].args).toMatchObject({ v: 6, list: '6', k: 1 });
		expect(sack[f.sackClear5].args).toMatchObject({ p: 2, list: '5' });
		expect(sack[f.sackLight1].args).toMatchObject({ v: 3, list: '3 8', k: 2, adds: 12 });
		expect(sack.map((x) => (x.msg === 'add' || x.msg === 'addLeaf' ? x.args!.u : 0)).filter(Boolean)).toEqual([8, 3, 5, 6, 7, 4, 2, 1]);
	});

	it('cost table: no swap is n(n-1)/2 on a path, the swap makes it n-1', () => {
		for (const r of COST_ROWS) {
			expect(r.noSwap).toBe((r.n * (r.n - 1)) / 2);
			expect(r.swap).toBe(r.n - 1);
		}
		expect(COST_ROWS.map((r) => r.n)).toEqual([8, 100, 1000, 100000]);
		const p = pathInput(8);
		expect(moveCount(p.parent, p.color, false)).toBe(28);
	});

	it('parser', () => {
		expect(parseInput('0 1 1 2', '3 3 1 2')).toEqual({ parent: [0, 0, 1, 1, 2], color: [0, 3, 3, 1, 2] });
		expect(parseInput('0 1 1 2', '3 3 1')).toBe('color');
		expect(parseInput('0 3 2', '1 1 1')).toBe('tree');
	});
});
