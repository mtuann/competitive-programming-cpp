import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { onSegment, orient, segmentsIntersect, type Pt } from '../engines/geometry/types';
import { crossing, crossFigure, newRoads, overview, roadsFigure, ROADS, slabFigure, slabs, sweepDemo, TRAP, trapezoids, trapFigure, walksFigure, workedSteps } from './figures';
import { below, CODE, EXAMPLE, letter, less, messages, oriented, randomInput, trace, yAt, type Input } from './sweep';

const run = (p: string, e: string, q: string) => {
	const r = sweepDemo.parse({ p, e, q });
	if (!r.ok) throw new Error(r.error);
	return { ...trace(r.value), steps: collect(sweepDemo.run(r.value, 'en')) };
};
const ex = sweepDemo.format(EXAMPLE);

describe('sweep demo', () => {
	it('code panel comes from the template', () => {
		expect(CODE.startsWith('for (auto &[p, type, i] : ev) {')).toBe(true);
		expect(CODE).toContain('active.upper_bound(p)');
	});
	it('contract', () => {
		checkDemoContract(expect, sweepDemo, { minSteps: 8 });
		expect(missingMessages(collect(sweepDemo.run(EXAMPLE, 'en')), messages)).toEqual([]);
	});
	it('rejects bad input', () =>
		checkErrors(expect, sweepDemo, [{ ...ex, q: '' }, { ...ex, q: '1' }, { ...ex, q: '10 0' }, { ...ex, p: '0 0, 1 1, 2 2', e: '1-3' }, { p: '0 0, 2 2, 0 2, 2 0', e: '1-2 3-4', q: '1 0' }, { ...ex, e: '1-1' }]));
	it('order and answers agree with the definitions on random drawings', () => {
		const rnd = seeded(11);
		for (let k = 0; k < 400; k += 1) {
			const d: Input = randomInput(rnd);
			if (k % 2) d.qs = Array.from({ length: 6 }, (): Pt => [randInt(rnd, -8, 8), randInt(rnd, -7, 7)]);
			const t = trace(d);
			const { segs, log, ans } = t;
			for (const e of log) for (let i = 0; i + 1 < e.active.length; i += 1) expect(below(segs, e.active[i], e.active[i + 1])).toBe(true);
			d.qs.forEach((q, i) => {
				const on = segs.some((s) => onSegment(s.a, s.b, q));
				expect(ans[i].on).toBe(on);
				if (on) return;
				// just right of q: the highest segment below
				const cand = segs.map((_, j) => j).filter((j) => segs[j].a[0] <= q[0] && q[0] < segs[j].b[0] && yAt(segs[j], q[0]) < q[1]);
				const key = (j: number) => yAt(segs[j], q[0]) + 1e-6 * ((segs[j].b[1] - segs[j].a[1]) / (segs[j].b[0] - segs[j].a[0]));
				expect(ans[i].seg).toBe(cand.length ? cand.reduce((a, b) => (key(a) > key(b) ? a : b)) : -1);
				// two points joined by a free segment are in the same face
				d.qs.forEach((r, j) => {
					if (!ans[j].on && !segs.some((s) => segmentsIntersect(q, r, s.a, s.b))) expect(ans[j].face).toBe(ans[i].face);
				});
			});
		}
	});
});

describe('page numbers', () => {
	it('worked example', () => {
		const w = workedSteps();
		expect(w).toEqual({ start: 2, swap: 4, triangle: 6, q1: 9, q4: 11, vertical: 13, q3: 16, q5: 22, total: 24 });
		const t = trace(EXAMPLE);
		const order = (k: number) => t.log[k].active.map(letter).join(' ');
		expect(order(w.start)).toBe('a f e');
		expect(order(w.swap)).toBe('a f d');
		expect(order(w.triangle)).toBe('a f g i d');
		expect(order(w.q1)).toBe('b f g i d');
		expect(order(w.vertical)).toBe('b f h i d');
		expect(order(w.q3)).toBe('b f d');
		expect(order(w.q5)).toBe('');
		expect(t.ans.map((a) => a.face)).toEqual([1, 3, 2, 2, 0]);
		expect(t.ans.map((a) => (a.seg < 0 ? '-' : letter(a.seg)))).toEqual(['b', 'g', 'f', 'i', '-']);
		expect(t.faces.faces).toBe(4);
		expect(t.faces.walks.length).toBe(5);
		expect(t.faces.walkArea).toEqual([49, -257, 208, 20, -20]);
		expect(t.faces.area2).toEqual([0, 49, 188, 20]);
		expect(8 - 9 + t.faces.faces).toBe(2 + 1); // V - E + F = C + 1
		const s = t.segs;
		const cr = (e: string, q: Pt) => orient(s[e.charCodeAt(0) - 97].a, s[e.charCodeAt(0) - 97].b, q);
		// the search for q1: b is below, f is above; order of a, f, e at their common end
		expect([cr('b', [0, -4]), cr('f', [0, -4])]).toEqual([14, -21]);
		expect([cr('i', [1, 5]), cr('d', [1, 5])]).toEqual([8, -7]);
		expect(orient([-7, -3], [0, -6], [7, -2])).toBe(49);
		expect(orient([-7, -3], [7, -2], [-6, 5])).toBe(111);
		// the walk below vertex 6 is the outer boundary of face 2
		expect(format('{a}', { a: t.faces.left[2 * 5] })).toBe('2');
	});
	it('guided exercise', () => {
		const a = run(ex.p, ex.e, '2 0, 2 2, 2 4, 2 5');
		expect(a.ans.map((x) => [x.seg < 0 ? '-' : letter(x.seg), x.on, x.face])).toEqual([['h', true, -1], ['h', true, -1], ['i', true, -1], ['f', false, 2]]);
		expect(a.steps.filter((s) => s.msg === 'vertex').length).toBe(1);
		const b = run(ex.p, ex.e, '-7 -5, -7 3, 7 1, 7 -5');
		expect(b.ans.map((x) => x.face)).toEqual([0, 0, 0, 0]);
		expect(b.ans.map((x) => (x.seg < 0 ? '-' : letter(x.seg)))).toEqual(['-', 'e', '-', '-']);
		const c = run(ex.p, `${ex.e} 1-6`, '0 2, 4 2');
		expect(c.faces.faces).toBe(4);
		expect(c.faces.walks.length).toBe(4);
		const d = run(ex.p, `${ex.e} 1-6 4-8`, '0 5, 4 2');
		expect(d.faces.faces).toBe(5);
		expect(new Set(d.ans.map((x) => x.face)).size).toBe(2);
		const e = run('0 0, 4 0, 4 4, 0 4', '1-2 2-3 3-4 4-1', '2 2, 2 -1, 2 5');
		expect(e.ans.map((x) => [x.seg < 0 ? '-' : letter(x.seg), x.face])).toEqual([['a', 1], ['-', 0], ['c', 0]]);
		expect(e.log.filter((x) => x.type !== 2).map((x) => `${x.type ? '+' : '-'}${letter(x.i)}`).join(' ')).toBe('+a +d -d +c -a +b -b -c');
	});
	it('crossing segments', () => {
		expect(crossing()).toEqual({ order: [0, 1], search: -1, truth: 1, y: [5.25, 2.25] });
	});
	it('slabs and versions', () => {
		const v = slabs(EXAMPLE);
		expect(v.map((x) => x.active.map(letter).join(''))).toEqual(['afe', 'afd', 'afgid', 'bfgid', 'bfhid', 'bfd', 'bfc']);
		expect(new Set(EXAMPLE.pts.map((p) => p[0])).size).toBe(7);
	});
	it('trapezoidal map', () => {
		expect(trapezoids(TRAP)).toBe(3 * TRAP.length + 1);
		expect(trapezoids(TRAP.slice(0, 1))).toBe(4);
	});
	it('roads', () => {
		expect(newRoads(ROADS)).toEqual([[[2, 1], [1, 3]], [[2, 3], [2, 1]], [[3, 3], [2, 3]], [[5, 1], [4, 2]]]);
		expect(ROADS.every((s) => less(s.a, s.b))).toBe(true);
	});
	it('bounds', () => {
		const cross = (half: bigint) => 2n * (2n * half) * (2n * half);
		expect(cross(10n ** 9n)).toBe(8n * 10n ** 18n);
		expect(cross(10n ** 9n) < 2n ** 63n).toBe(true);
		expect(cross(10n ** 11n)).toBe(8n * 10n ** 22n);
		expect(cross(10n ** 11n) > 2n ** 63n).toBe(true);
		expect(cross(10n ** 11n) < 2n ** 127n).toBe(true);
		expect(3e4 * 1.2e5).toBe(3.6e9);
	});
	it('figures have both languages', () => {
		for (const f of [overview, walksFigure, crossFigure, slabFigure, trapFigure, roadsFigure]) for (const l of ['en', 'vi'] as const) expect(f(l).scene.title).toBeTruthy();
		expect(oriented(EXAMPLE).edges[3]).toEqual([5, 4]);
	});
});
