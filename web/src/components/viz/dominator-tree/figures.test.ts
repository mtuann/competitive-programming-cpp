import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import type { GraphInput } from '../engines/graph-algo/types';
import * as F from './figures';
import { EXAMPLE, bruteIdom, dtLines, dtMessages } from './dominator';

describe('dominator-tree figures', () => {
	it('code panel finds every line', () => {
		for (const [k, v] of Object.entries(dtLines)) expect(v, k).toBeGreaterThan(0);
	});

	it('worked example: numbers printed on the page', () => {
		const st = F.run();
		const f = F.frames();
		const a = F.answer();
		expect(a.num).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		expect(a.idom.map((x) => x + 1)).toEqual([1, 1, 2, 2, 1, 1, 3, 2]);
		expect(a.sdom.slice(1).map((x) => x + 1)).toEqual([1, 2, 2, 1, 2, 3, 2]);
		expect(a.pre.slice(1).map((x) => x + 1)).toEqual([1, 2, 2, 1, 5, 3, 2]);
		expect(a.corrections).toBe(1);
		expect(a.idom).toEqual(bruteIdom(EXAMPLE, 0));
		expect([f.count, f.sdomSteps]).toEqual([17, 7]);
		expect(f.dfsDone).toBe(7);
		expect(st[f.firstSdom].args).toMatchObject({ w: 8, s: 2, p: 2 });
		expect(st[f.sdomOf(6)].args).toMatchObject({ w: 6, s: 2, preds: '5, 8 (eval → 2)' });
		expect(st[f.sdomOf(5)].args).toMatchObject({ w: 5, s: 1, preds: '1, 4' });
		expect(st[f.sdomOf(4)].args).toMatchObject({ w: 4, s: 2, preds: '3, 8 (eval → 2)' });
		expect(f.deferred).toBe(f.sdomOf(3));
		expect(st[f.deferred].args?.decisions).toBe('idom(6) = idom(5) later; idom(4) = 2; idom(3) = 2');
		expect(st[f.sdomOf(8)].args?.decisions).toBe('idom(8) = 2');
		expect(st[f.sdomOf(2)].args?.decisions).toBe('idom(5) = 1; idom(2) = 1');
		expect([f.sdomOf(8), f.sdomOf(6), f.sdomOf(5), f.sdomOf(3), f.fix, f.last]).toEqual([8, 10, 11, 13, 15, 16]);
		expect(st[f.fix].args).toMatchObject({ w: 6, s: 2, u: 5, x: 1 });
		expect(st[f.last].args?.tree).toBe('1→2, 2→3, 2→4, 1→5, 1→6, 3→7, 2→8');
		expect(missingMessages(st, dtMessages)).toEqual([]);
		expect(Object.keys(dtMessages.en).sort()).toEqual(Object.keys(dtMessages.vi).sort());
		expect(st.length).toBeGreaterThanOrEqual(8);
		expect(st.length).toBeLessThanOrEqual(80);
	});

	it('random graphs: the template run equals the brute force', () => {
		const rand = seeded(757);
		for (let it = 0; it < 400; it += 1) {
			const n = 1 + Math.floor(rand() * 8);
			const m = Math.floor(rand() * 2.5 * n);
			const seen = new Set<string>();
			const edges: GraphInput['edges'] = [];
			for (let i = 0; i < m; i += 1) {
				const u = Math.floor(rand() * n);
				const v = Math.floor(rand() * n);
				if (u === v || seen.has(`${u}>${v}`)) continue;
				seen.add(`${u}>${v}`);
				edges.push({ u, v, w: 1 });
			}
			const g: GraphInput = { n, directed: true, weighted: false, edges };
			const r = Math.floor(rand() * n);
			expect(F.answer(g, r).idom).toEqual(bruteIdom(g, r));
			expect(F.run(g, r).length).toBeLessThanOrEqual(80);
		}
	});

	it('the DAG case and the unreachable message', () => {
		expect(F.dagIdom(7, F.DAG_EDGES).slice(1)).toEqual([1, 1, 1, 1, 4, 4, 4]);
		const g: GraphInput = { n: 3, directed: true, weighted: false, edges: [{ u: 1, v: 2, w: 1 }] };
		const st = F.run(g, 0);
		expect(st.some((s) => s.msg === 'unreach')).toBe(true);
		expect(F.answer(g, 0).idom).toEqual([0, -1, -1]);
	});
});
