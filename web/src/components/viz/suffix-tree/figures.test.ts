import { describe, expect, test } from 'vitest';
import { counterexample, distinctOf, exampleSteps, overview, phaseTable, pickStep, scale, stepFigure, suffixArrayTable } from './figures';

describe('Suffix Tree page: numbers printed on the page', () => {
	test('overview: aybabtu{ has 11 nodes, the query bab ends inside the edge into leaf 3, answer 2 (3 counting from 1)', () => {
		const ov = overview('en');
		expect(ov.tree.nodes).toHaveLength(11);
		expect(ov.tree.nodes.filter((n) => n.sub).length).toBe(8);
		const done = ov.tree.nodes.find((n) => n.mark === 'done')!;
		expect(done.id).toBe(3);
		expect(done.sub).toBe('[2]');
		expect(done.edgeLabel).toBe('abtu{');
		expect(ov.tree.nodes.find((n) => n.id === 6)!.edgeLabel).toBe('b');
		const last = exampleSteps('aybabtu', 'bab').at(-1)!;
		expect(last.msg).toBe('qmid');
		expect(last.vars).toMatchObject({ v: 3, first: 2, count: 1 });
		expect(overview('vi').tree.title).not.toBe(ov.tree.title);
	});

	test('worked example abab{: 22 steps, 8 nodes, phase trace', () => {
		expect(exampleSteps()).toHaveLength(22);
		expect(phaseTable('en').rows).toEqual([
			[0, 'a', 1, 0, 'no', '""'],
			[1, 'b', 1, 0, 'no', '""'],
			[2, 'a', 0, 0, 'yes', '"a"'],
			[3, 'b', 0, 0, 'yes', '"ab"'],
			[4, '{', 3, 2, 'no', '""'],
		]);
		const fin = stepFigure('final', 'en');
		expect(fin.tree.nodes).toHaveLength(8);
		expect(fin.tree.nodes.filter((n) => n.sub).map((n) => n.sub)).toEqual(['[4]', '[2]', '[0]', '[3]', '[1]']);
		expect(fin.tree.extraEdges.map((e) => [e.from, e.to])).toEqual([
			[3, 5],
			[5, 0],
		]);
		expect(distinctOf('abab')).toBe(7);
	});

	test('step figures', () => {
		const p1 = stepFigure('p1', 'en');
		expect(p1.tree.nodes.map((n) => n.edgeLabel ?? '')).toEqual(['', 'ab', 'b']);
		const s3 = stepFigure('stop3', 'en');
		expect(s3.tree.nodes.map((n) => n.edgeLabel ?? '')).toEqual(['', 'abab', 'bab']);
		expect(s3.tree.nodes.find((n) => n.id === 1)!.edgeMark).toBe('candidate'); // active point "ab" inside the edge
		const sp = stepFigure('split', 'en');
		expect(sp.tree.nodes.filter((n) => n.mark === 'active').map((n) => n.id)).toEqual([3, 4]);
		expect(sp.tree.nodes.find((n) => n.id === 3)!.edgeLabel).toBe('ab');
		const ls = stepFigure('linkSplit', 'en');
		expect(ls.tree.nodes.find((n) => n.mark === 'active')!.id).toBe(5);
		expect(ls.tree.extraEdges).toEqual([{ from: 3, to: 5, mark: 'active' }]);
		const q = stepFigure('query', 'en');
		expect(q.tree.nodes.find((n) => n.mark === 'done')!.id).toBe(2);
		expect(pickStep('query').vars).toMatchObject({ first: 1, count: 1 });
		for (const lang of ['en', 'vi'] as const)
			for (const key of ['p1', 'stop3', 'split', 'linkSplit', 'final', 'query'] as const) {
				const f = stepFigure(key, lang);
				const ids = new Set(f.tree.nodes.map((n) => n.id));
				for (const n of f.tree.nodes) if (n.parent !== null) expect(ids.has(n.parent)).toBe(true);
				for (const e of f.tree.extraEdges) expect(ids.has(e.from) && ids.has(e.to)).toBe(true);
				expect(f.legend.length).toBeGreaterThan(0);
			}
	});

	test('counterexample: without the terminator the counts of a, b, ab drop to 1, first positions stay', () => {
		const ce = counterexample('en');
		expect(ce.rows).toEqual([
			['a', 2, 1, 0, 0],
			['b', 2, 1, 1, 1],
			['ab', 2, 1, 0, 0],
			['ba', 1, 1, 1, 1],
			['bab', 1, 1, 1, 1],
		]);
		expect(Object.keys(ce.marks)).toEqual(['0,2', '1,2', '2,2']);
	});

	test('leaf order = suffix array of abab with LCP', () => {
		expect(suffixArrayTable('en').rows).toEqual([
			[0, 2, 'ab', '-'],
			[1, 0, 'abab', 2],
			[2, 3, 'b', 0],
			[3, 1, 'bab', 1],
		]);
	});

	test('How Far It Scales', () => {
		const s = scale();
		expect(s.maxNodes).toBe(200002);
		expect(s.bytesPerNode).toBe(128);
		expect(s.mb).toBe(25.6);
		expect(s.naive).toBe(5e10);
		expect(s.cf123max).toBe('166671666700000');
	});
});
