import { describe, expect, it } from 'vitest';
import { lineOf } from '../../kit/stepper/code';
import { seeded, stepsOf, type EngineDemo } from '../../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../../kit/stepper/demo-contract';
import { stErrors, stLabels } from './labels';
import { BUILD_CODE, BUILD_LINES, buildDemo } from './demos/build';
import { DESCENT_LINES, bruteFirstAtLeast, descentDemo } from './demos/descent';
import { KTH_LINES, bruteKth, kthDemo } from './demos/kth';
import { ITER_QUERY_LINES, ITER_SET_LINES, iterQueryDemo, updateDemo } from './demos/iterative';
import { LAZY_CODE, LAZY_LINES, bruteLazy, lazyDemo, parseOps, type LazyInput, type LazyOp } from './demos/lazy';
import { SET_LINES, setDemo } from './demos/point';
import { MIN_QUERY_CODE, MIN_QUERY_LINES, SUM_QUERY_CODE, SUM_QUERY_LINES, minQueryDemo, sumQueryDemo, type RangeInput } from './demos/query';
import { stDemos } from './demos';
import { buildValues, bruteFold, intervalText, layoutShape, shapeOf, type StFrame, type StShape } from './types';

const last = <I,>(demo: EngineDemo<I, StFrame>, input: I) => stepsOf(demo, input, 'en').at(-1)!.state;

/** Random array with a 0-based half-open [l, r) (iterative demo); add 1 to l for the 1-based inclusive [l + 1, r]. */
function randomRangeInput(rnd: () => number, minN = 2): RangeInput {
	const n = minN + Math.floor(rnd() * (17 - minN));
	const a = Array.from({ length: n }, () => Math.floor(rnd() * 41) - 20);
	const l = Math.floor(rnd() * n);
	const r = l + 1 + Math.floor(rnd() * (n - l));
	return { a, l, r };
}
const to1 = ({ a, l, r }: RangeInput): RangeInput => ({ a, l: l + 1, r });

/** Canonical decomposition: ≤ 2 used nodes per level, pairwise disjoint, union exactly [l, r). */
function checkDecomposition(shape: StShape, used: number[], l: number, r: number) {
	const perLevel = new Map<number, number>();
	const seen = new Set<number>();
	for (const u of used) {
		const x = shape.byId.get(u)!;
		perLevel.set(x.depth, (perLevel.get(x.depth) ?? 0) + 1);
		for (const i of x.cover) {
			expect(seen.has(i), `index ${i} covered twice`).toBe(false);
			seen.add(i);
		}
	}
	for (const c of perLevel.values()) expect(c).toBeLessThanOrEqual(2);
	expect([...seen].sort((p, q) => p - q)).toEqual(Array.from({ length: r - l }, (_, k) => l + k));
}

describe('segment-tree shape and layout', () => {
	it('1-based closed shape of the templates: [1, 5] splits into [1, 3] and [4, 5]', () => {
		const s = shapeOf(5, 'recursive', 'closed', 1);
		expect(s.base).toBe(1);
		expect(intervalText(s.byId.get(1)!, 'closed', 1)).toBe('[1,5]');
		expect(intervalText(s.byId.get(2)!, 'closed', 1)).toBe('[1,3]');
		expect(intervalText(s.byId.get(3)!, 'closed', 1)).toBe('[4,5]');
		expect(intervalText(s.byId.get(4)!, 'closed', 1)).toBe('[1,2]');
		// a leaf shows its 1-based index
		expect(intervalText(s.nodes.find((x) => x.leaf && x.l === 0)!, 'closed', 1)).toBe('1');
	});
	it('recursive shape follows the half-open split', () => {
		const s = shapeOf(5, 'recursive');
		expect(s.byId.get(2)).toMatchObject({ l: 0, r: 1 });
		expect(s.byId.get(3)).toMatchObject({ l: 2, r: 4 });
		expect(s.nodes.filter((x) => x.leaf).map((x) => x.l).sort()).toEqual([0, 1, 2, 3, 4]);
		const c = shapeOf(5, 'recursive', 'closed');
		expect(c.byId.get(2)).toMatchObject({ l: 0, r: 2 });
	});
	it('iterative shape: leaf i = node n + i, 2n - 1 nodes, wrapped nodes when n is not a power of two', () => {
		const s = shapeOf(5, 'iterative');
		expect(s.nodes.length).toBe(9);
		expect(s.byId.get(7)!.cover).toEqual([2]);
		expect(s.byId.get(2)!.cover).toEqual([0, 3, 4]);
		expect(s.byId.get(1)!.cover).toEqual([0, 1, 2, 3, 4]);
	});
	it('nodes of one level never overlap, leaves sit over their cells (n = 2..16, both layouts)', () => {
		for (const layout of ['recursive', 'iterative'] as const) {
			for (let n = 2; n <= 16; n += 1) {
				const a = Array.from({ length: n }, (_, i) => (i * 37) % 100 - 9);
				const shape = shapeOf(n, layout);
				const L = layoutShape(shape, buildValues(shape, 'sum', a), a, 'half');
				const levels = new Map<number, { x: number; w: number }[]>();
				for (const x of shape.nodes) levels.set(x.depth, [...(levels.get(x.depth) ?? []), L.boxes.get(x.id)!]);
				for (const row of levels.values()) {
					row.sort((p, q) => p.x - q.x);
					for (let k = 1; k < row.length; k += 1) expect(row[k].x - row[k].w / 2, `${layout} n=${n}`).toBeGreaterThanOrEqual(row[k - 1].x + row[k - 1].w / 2);
				}
				for (const x of shape.nodes.filter((y) => y.leaf)) expect(L.boxes.get(x.id)!.x).toBeCloseTo(L.cellX(x.l) + L.cellW / 2);
				expect(L.width).toBeGreaterThanOrEqual(L.stripWidth);
			}
		}
	});
});

describe('segment-tree demos: contract', () => {
	for (const [name, demo] of Object.entries(stDemos)) {
		it(`${name}: contract, default step count in 8..120`, () => checkDemoContract(expect, demo as EngineDemo<unknown, StFrame>, { minSteps: 8, maxSteps: 120 }));
	}
	it('every random input stays under 400 steps', () => {
		const rnd = seeded(11);
		for (const demo of Object.values(stDemos) as EngineDemo<unknown, StFrame>[])
			for (let k = 0; k < 30; k += 1) expect(stepsOf(demo, demo.random(rnd), 'en').length).toBeLessThan(400);
	});
	it('EN / VI label and error keys match', () => {
		expect(Object.keys(stLabels.vi).sort()).toEqual(Object.keys(stLabels.en).sort());
		expect(Object.keys(stErrors.vi).sort()).toEqual(Object.keys(stErrors.en).sort());
	});
});

describe('segment-tree demos: code panels come from the templates', () => {
	it('every line needle is found', () => {
		const tables: Record<string, number>[] = [BUILD_LINES, SET_LINES, SUM_QUERY_LINES, MIN_QUERY_LINES, DESCENT_LINES, KTH_LINES, LAZY_LINES, ITER_SET_LINES, ITER_QUERY_LINES];
		for (const t of tables) for (const [k, v] of Object.entries(t)) expect(v, k).toBeGreaterThan(0);
	});
	it('panels are the template functions', () => {
		expect(BUILD_CODE.startsWith('void build(int v, int tl, int tr')).toBe(true);
		expect(setDemo.code.startsWith('void update(int v, int tl, int tr, int pos')).toBe(true);
		expect(lineOf(SUM_QUERY_CODE, 'push(v')).toBe(0);
		expect(SUM_QUERY_CODE).toContain('return query(2 * v, tl, tm, l, r) + query(2 * v + 1, tm + 1, tr, l, r);');
		expect(MIN_QUERY_CODE).toContain('return min(query_min(2 * v, tl, tm, l, r), query_min(2 * v + 1, tm + 1, tr, l, r));');
		expect(descentDemo.code.startsWith('int first_at_least(int v, int tl, int tr')).toBe(true);
		expect(kthDemo.code.startsWith('int kth(int v, int tl, int tr, long long k)')).toBe(true);
		expect(LAZY_CODE).toContain('void push(int v, int tl, int tr)');
		expect(LAZY_CODE.trim().endsWith('}')).toBe(true);
		expect(updateDemo.code.startsWith('void set_value')).toBe(true);
		expect(iterQueryDemo.code.startsWith('long long query(int l, int r) const')).toBe(true);
	});
});

describe('segment-tree demos: answers vs brute force', () => {
	it('build: every node equals the sum of its interval', () => {
		const rnd = seeded(1);
		for (let k = 0; k < 40; k += 1) {
			const { a } = randomRangeInput(rnd);
			const f = last(buildDemo, a);
			for (const x of f.shape.nodes) expect(f.values[x.id]).toBe(bruteFold('sum', a, x.l, x.r + 1));
			expect(f.shape.base).toBe(1);
		}
	});
	it('range sum and range min: answer and canonical decomposition', () => {
		const rnd = seeded(2);
		for (let k = 0; k < 120; k += 1) {
			const input = randomRangeInput(rnd);
			for (const [demo, op] of [
				[sumQueryDemo, 'sum'],
				[minQueryDemo, 'min'],
			] as const) {
				const f = last(demo, to1(input));
				expect(f.result!.answer).toBe(bruteFold(op, input.a, input.l, input.r));
				checkDecomposition(f.shape, f.result!.used as number[], input.l, input.r);
			}
		}
	});
	it('iterative query [l, r): answer and decomposition, any n', () => {
		const rnd = seeded(3);
		for (let k = 0; k < 120; k += 1) {
			const input = randomRangeInput(rnd);
			const f = last(iterQueryDemo, input);
			expect(f.result!.answer).toBe(bruteFold('sum', input.a, input.l, input.r));
			checkDecomposition(f.shape, f.result!.used as number[], input.l, input.r);
		}
	});
	it('iterative point update: tree equals a rebuild of the updated array', () => {
		const rnd = seeded(4);
		for (let k = 0; k < 60; k += 1) {
			const { a } = randomRangeInput(rnd);
			const updates = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => [Math.floor(rnd() * a.length), Math.floor(rnd() * 199) - 99] as [number, number]);
			const f = last(updateDemo, { a, updates });
			const b = [...a];
			for (const [p, v] of updates) b[p] = v;
			const want = buildValues(f.shape, 'sum', b);
			for (const x of f.shape.nodes) expect(f.values[x.id]).toBe(want[x.id]);
			expect(f.result!.array).toEqual(b);
		}
	});
	it('recursive point update: tree equals a rebuild of the updated array', () => {
		const rnd = seeded(7);
		for (let k = 0; k < 60; k += 1) {
			const { a } = randomRangeInput(rnd);
			const updates = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => [1 + Math.floor(rnd() * a.length), Math.floor(rnd() * 199) - 99] as [number, number]);
			const f = last(setDemo, { a, updates });
			const b = [...a];
			for (const [p, v] of updates) b[p - 1] = v;
			const want = buildValues(f.shape, 'sum', b);
			for (const x of f.shape.nodes) expect(f.values[x.id]).toBe(want[x.id]);
			expect(f.result!.array).toEqual(b);
		}
	});
	it('descent: first index ≥ l with a[i] ≥ x', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 150; k += 1) {
			const { a } = randomRangeInput(rnd);
			const x = Math.floor(rnd() * 45) - 22;
			const l = 1 + Math.floor(rnd() * a.length);
			const want = bruteFirstAtLeast(a, x, l);
			let direct = -1;
			for (let i = l; i <= a.length; i += 1) if (a[i - 1] >= x) { direct = i; break; }
			expect(want).toBe(direct);
			expect(last(descentDemo, { a, x, l }).result!.answer).toBe(want);
		}
	});
	it('kth: smallest p with a[1] + ... + a[p] ≥ k', () => {
		const rnd = seeded(15);
		for (let it = 0; it < 150; it += 1) {
			const n = 2 + Math.floor(rnd() * 15);
			const a = Array.from({ length: n }, () => Math.floor(rnd() * 4));
			const total = a.reduce((s, x) => s + x, 0);
			const k = 1 + Math.floor(rnd() * (total + 2));
			expect(last(kthDemo, { a, k }).result!.answer).toBe(bruteKth(a, k));
		}
		expect(bruteKth([1, 0, 1, 1, 0, 1, 0, 1], 3)).toBe(4);
	});
	it('lazy range add + range sum', () => {
		const rnd = seeded(6);
		for (let k = 0; k < 120; k += 1) {
			const { a } = randomRangeInput(rnd);
			const ops: LazyOp[] = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => {
				const l = 1 + Math.floor(rnd() * a.length);
				const r = l + Math.floor(rnd() * (a.length - l + 1));
				return rnd() < 0.5 ? { kind: 'add', l, r, x: Math.floor(rnd() * 19) - 9 } : { kind: 'sum', l, r };
			});
			const input: LazyInput = { a, ops };
			expect(last(lazyDemo, input).result!.answers).toEqual(bruteLazy(input));
		}
	});
	it('lazy: the default example pushes tags down (tags move between frames)', () => {
		const steps = stepsOf(lazyDemo, lazyDemo.example, 'en');
		expect(steps.some((s) => s.msg === 'partial.push')).toBe(true);
		expect(steps.some((s) => Object.values(s.state.tags ?? {}).some((t) => t?.mark === 'visited'))).toBe(true);
	});
});

describe('segment-tree demos: parse errors (both languages)', () => {
	it('build', () => checkErrors(expect, buildDemo, [{ a: '' }, { a: '1' }, { a: '1 x' }, { a: '1.5 2' }, { a: '100 1' }, { a: Array(17).fill(1).join(' ') }]));
	it('range queries', () => {
		for (const demo of [sumQueryDemo, minQueryDemo])
			checkErrors(expect, demo as EngineDemo<unknown, StFrame>, [
				{ a: '1 2 3', l: '3', r: '2' },
				{ a: '1 2 3', l: '0', r: '2' },
				{ a: '1 2 3', l: '1', r: '4' },
				{ a: '1 2 3', l: 'a', r: '2' },
				{ a: '', l: '1', r: '1' },
			]);
		checkErrors(expect, iterQueryDemo as EngineDemo<unknown, StFrame>, [
			{ a: '1 2 3', l: '2', r: '2' },
			{ a: '1 2 3', l: '0', r: '4' },
			{ a: '1 2 3', l: '-1', r: '2' },
			{ a: '1 2 3', l: 'a', r: '2' },
			{ a: '', l: '0', r: '1' },
		]);
	});
	it('update', () => checkErrors(expect, updateDemo, [{ a: '1 2 3', u: '3 1' }, { a: '1 2 3', u: '0' }, { a: '1 2 3', u: '0 1; 1 1; 2 1; 0 2' }, { a: '1 2 3', u: '0 100' }, { a: '1 2 3', u: '' }]));
	it('set', () => checkErrors(expect, setDemo, [{ a: '1 2 3', u: '0 1' }, { a: '1 2 3', u: '4 1' }, { a: '1 2 3', u: '1' }, { a: '1 2 3', u: '1 100' }, { a: '1 2 3', u: '' }]));
	it('kth', () => checkErrors(expect, kthDemo, [{ a: '1 -2 3', k: '1' }, { a: '1 2 3', k: '0' }, { a: '1 2 3', k: 'q' }]));
	it('descent', () => checkErrors(expect, descentDemo, [{ a: '1 2 3', x: '200', l: '1' }, { a: '1 2 3', x: '1', l: '0' }, { a: '1 2 3', x: '1', l: '4' }, { a: '1 2 3', x: 'q', l: '1' }]));
	it('lazy', () => {
		checkErrors(expect, lazyDemo, [{ a: '1 2 3', ops: 'add 1 4 1' }, { a: '1 2 3', ops: 'add 0 2 1' }, { a: '1 2 3', ops: 'mul 1 2 1' }, { a: '1 2 3', ops: 'sum 1 2 5' }, { a: '1 2 3', ops: 'add 1 2 10' }, { a: '1 2 3', ops: '' }]);
		expect(parseOps('add 1 3 -2; sum 2 3', 3)).toEqual([{ kind: 'add', l: 1, r: 3, x: -2 }, { kind: 'sum', l: 2, r: 3 }]);
		expect(parseOps('sum 3 3', 3)).toEqual([{ kind: 'sum', l: 3, r: 3 }]);
	});
});
