import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { randInt, seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { shapeFigure, stepIndex } from './figures';
import { bruteOps, EXAMPLE, formatKeys, L, parseKeys, parseOps, runOps, SKIP_CODE, SkipList, skipDemo, skipSteps, type Op, type SkipInput } from './skiplist';

function checkLevels(s: SkipList) {
	const order = s.order();
	for (let i = 1; i < order.length; i++) expect(s.key[order[i - 1]]).toBeLessThan(s.key[order[i]]);
	let maxh = 1;
	for (const v of order) maxh = Math.max(maxh, s.h[v]);
	expect(s.top).toBe(maxh);
	for (let l = 1; l < s.top; l++) {
		const below: number[] = [];
		for (let v = s.next(0, l - 1); v; v = s.next(v, l - 1)) below.push(v);
		const here: number[] = [];
		for (let v = s.next(0, l); v; v = s.next(v, l)) here.push(v);
		expect(here).toEqual(below.filter((v) => s.h[v] > l));
	}
}

describe('skip list demo (skiplist-ordered-set.cpp)', () => {
	it('passes the engine contract', () => checkDemoContract(expect, skipDemo, { minSteps: 8, maxSteps: 120 }));
	it('every code line exists', () => {
		for (const v of Object.values(L)) expect(v).toBeGreaterThan(0);
		expect(SKIP_CODE).toContain('int ceil(long long x)');
	});
	it('matches the brute force and keeps the level invariants', () => {
		const r = seeded(5);
		for (let k = 0; k < 500; k++) {
			const n = randInt(r, 0, 10);
			const xs = new Set<number>();
			while (xs.size < n) xs.add(randInt(r, 0, k % 2 ? 12 : 99));
			const keys = [...xs].map((x) => ({ x, h: randInt(r, 1, 5) }));
			const ops: Op[] = Array.from({ length: randInt(r, 1, 12) }, () => {
				const x = randInt(r, 0, k % 2 ? 12 : 99);
				const t = randInt(r, 0, 4);
				return t === 0 ? { t: '+', x, h: randInt(r, 1, 5) } : { t: (['-', '?', 'C', 'F'] as const)[t - 1], x };
			});
			const input: SkipInput = { keys, ops };
			expect(runOps(input)).toEqual(bruteOps(input));
			const steps = collect(skipSteps(input, 'en'));
			expect(steps[steps.length - 1].args?.out).toBe(runOps(input).join(' ') || '—');
			const s = new SkipList(keys);
			checkLevels(s);
			for (const op of ops) {
				if (op.t === '+') s.insert(op.x, op.h);
				else if (op.t === '-') s.erase(op.x);
				checkLevels(s);
			}
		}
	});
});

describe('page numbers', () => {
	it('worked example', () => {
		expect(runOps(EXAMPLE)).toEqual([44, 18]);
		const ix = stepIndex();
		const steps = collect(skipSteps(EXAMPLE, 'en'));
		expect(ix).toEqual({ total: 42, initial: 0, ceil: 8, insStart: 9, insHeight: 16, insDone: 20, erStart: 21, erFound: 28, erShrink: 33, floor: 40 });
		expect(steps[0].args).toMatchObject({ n: 9, top: 4 });
		expect(steps[ix.ceil].args).toMatchObject({ k: 44, c: 5 });
		// the search path of 40: H (level 3) -> 25; 25 (levels 2, 1) -> 38 (level 1, 0)
		expect(steps[ix.ceil].state.upd).toEqual(['update[3] = 25', 'update[2] = 25', 'update[1] = 38', 'update[0] = 38']);
		expect(steps[ix.insDone].args).toMatchObject({ h: 3, c: 5 });
		expect(steps[ix.erFound].state.upd).toEqual(['update[3] = H', 'update[2] = H', 'update[1] = 12', 'update[0] = 18']);
		// during the search only the levels already left have update[] set
		expect(steps[4].state.upd).toEqual(['update[3] = 25', 'update[2] = 25']);
		expect(steps[ix.erShrink].args).toMatchObject({ t0: 4, t: 3 });
		expect(steps[ix.floor].args).toMatchObject({ k: 18, c: 5 });
	});
	it('perfect and flat skip lists', () => {
		// search for 8 in keys 1..8: H-8 | H-4-8 | 4-6-8 | 6-7-8 = 7 comparisons; 15 in the odd keys: 8
		const p = shapeFigure('en', 'perfect');
		expect(p.heights).toEqual([1, 2, 1, 3, 1, 2, 1, 4]);
		expect(p.comps).toBe(7);
		const f = shapeFigure('en', 'flat');
		expect(f.heights).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
		expect(f.comps).toBe(8);
	});
	it('guided exercise', () => {
		const last = (keys: string, ops: string) => {
			const input = { keys: parseKeys(keys)!, ops: parseOps(ops)! };
			return collect(skipSteps(input, 'en'));
		};
		// 2: five keys of height 1: 4 moves + 1 stop; with heights 1 2 1 3 1: H->40 on level 2, then 50 on level 0
		expect(last('10:1 20:1 30:1 40:1 50:1', '? 50').find((s) => s.msg === 'contains.yes')?.args).toMatchObject({ c: 5 });
		expect(last('10:1 20:2 30:1 40:3 50:1', '? 50').find((s) => s.msg === 'contains.yes')?.args).toMatchObject({ c: 2 });
		// 3: a height above the top raises it and update[4] is the head
		const raise = last(formatKeys(EXAMPLE.keys), '+ 60:5').find((s) => s.msg === 'ins.raise');
		expect(raise?.args).toMatchObject({ t0: 4, t1: 4, h: 5 });
		expect(raise?.state.upd[0]).toBe('update[4] = H');
		// 4: erasing the only tall tower drops the top to the next tallest
		expect(last('5:1 12:2 25:4 31:1', '- 25').find((s) => s.msg === 'er.shrink')?.args).toMatchObject({ t0: 4, t: 2 });
		// 5: floor of a present key and below the minimum
		const fl = last(formatKeys(EXAMPLE.keys), 'F 50, F 4');
		expect(fl.find((s) => s.msg === 'floor.hit')?.args).toMatchObject({ k: 50 });
		expect(fl.find((s) => s.msg === 'floor.none')?.args).toMatchObject({ k: -1 });
	});
});
