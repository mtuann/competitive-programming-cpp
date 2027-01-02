import { describe, expect, it } from 'vitest';
import { collect } from '../kit/types';
import { missingMessages } from '../kit/stepper/code';
import { randInt, seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { orient, type Pt } from '../engines/geometry/types';
import { bridge, bridgeDemo, bridgeMessages, BRIDGE_CODE, bruteBridge, build, corners, tops } from './bridge';
import { bounds, bridgeSteps, chainsAfter, counterDemo, deletion, workedSteps } from './figures';
import { addLower, addUpper, contains, HULL_CODE, insertDemo, messages, SAMPLE, staticUpper } from './insert-hull';

const flip = (p: Pt): Pt => [p[0], 0 - p[1]];
/** q in the hull <=> q is an input point, or no input point a has all points left of q -> a (or on that ray). */
const inside = (p: Pt[], q: Pt) =>
	p.some((a) => a[0] === q[0] && a[1] === q[1]) ||
	!p.some((a) => p.every((b) => orient(q, a, b) > 0 || (orient(q, a, b) === 0 && (a[0] - q[0]) * (b[0] - q[0]) + (a[1] - q[1]) * (b[1] - q[1]) > 0)));

describe('insert-only demo', () => {
	it('code panel comes from the template', () => {
		expect(HULL_CODE.startsWith('bool add(ll x, ll y) {\n    if (covers(x, y)) return false;')).toBe(true);
		expect(HULL_CODE).toContain('bool contains(');
	});
	it('contract', () => {
		checkDemoContract(expect, insertDemo, { minSteps: 8 });
		checkDemoContract(expect, counterDemo, { minSteps: 1, randomRuns: 1 });
		expect(missingMessages(collect(insertDemo.run(SAMPLE, 'en')), messages)).toEqual([]);
	});
	it('rejects bad input', () => checkErrors(expect, insertDemo, [{ p: '', q: '0 0' }, { p: '1 2 3', q: '0 0' }, { p: '1 20', q: '0 0' }, { p: '1 2', q: '' }, { p: '1 2', q: '1 2 3 4' }]));
	it('chains and query agree with a static hull', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 1500; k++) {
			const r = randInt(rnd, 1, 5);
			const pts = Array.from({ length: randInt(rnd, 1, 10) }, (): Pt => [randInt(rnd, -r, r), randInt(rnd, -r, r)]);
			const q: Pt = [randInt(rnd, -r, r), randInt(rnd, -r, r)];
			let up: Pt[] = [];
			let down: Pt[] = [];
			for (const p of pts) (up = addUpper(up, p).h), (down = addLower(down, p).h);
			expect(up).toEqual(staticUpper(pts));
			expect(down).toEqual(staticUpper(pts.map(flip)).map(flip));
			expect(contains(up, down, q)).toBe(inside(pts, q));
			const last = stepsOf(insertDemo, { pts, q }, 'en').at(-1)!;
			expect(last.args!.ans).toBe(inside(pts, q) ? 'YES' : 'NO');
			expect(last.state.panels![0].items.map((i) => i.sub)).toEqual(up.map((p) => `${p[0]},${p[1]}`));
		}
	});
});

describe('bridge demo', () => {
	it('code panel', () => expect(BRIDGE_CODE.startsWith('pair<Point, Point> bridge(')).toBe(true));
	it('contract', () => {
		checkDemoContract(expect, bridgeDemo, { minSteps: 5 });
		expect(missingMessages(collect(bridgeDemo.run(bridgeDemo.example, 'en')), bridgeMessages)).toEqual([]);
	});
	it('rejects bad input', () => checkErrors(expect, bridgeDemo, [{ p: '1 1' }, { p: '1 1, 1 2' }, { p: '1 2 3' }, { p: '0 0, 10 0' }]));
	it('bridges and corners agree with brute force', () => {
		const rnd = seeded(6);
		for (let k = 0; k < 3000; k++) {
			const r = randInt(rnd, 1, 9);
			const s = tops(Array.from({ length: randInt(rnd, 2, 14) }, (): Pt => [randInt(rnd, -r, r), randInt(rnd, -3, 3)]));
			if (s.length < 2) continue;
			const mid = (s.length + 1) >> 1;
			expect(bridge(build(s.slice(0, mid)), build(s.slice(mid)), s[mid - 1][0])).toEqual(bruteBridge(s.slice(0, mid), s.slice(mid)));
			expect(corners(build(s))).toEqual(staticUpper(s));
		}
	});
});

describe('page numbers', () => {
	it('worked example', () => {
		expect(workedSteps()).toEqual({ triangle: 5, six: 13, covered: 14, insert8: 17, pop6: 18, flat4: 19, end9: 22, query: 25, total: 26 });
		const s = collect(insertDemo.run(SAMPLE, 'en'));
		expect(s[18].args).toMatchObject({ a: '8', b: '6', c: '2', cross: 4 });
		expect(s[19].args).toMatchObject({ a: '1', b: '4', c: '8', cross: 0 });
		expect(s[22].args).toMatchObject({ a: '9', b: '1', c: '8', cross: 36 });
		expect(s[23].args).toMatchObject({ a: '9', b: '8', c: '2', cross: -60 });
		expect(s[25].args).toMatchObject({ ans: 'YES' });
		expect(chainsAfter(3)).toMatchObject({ upIds: [1, 2], downIds: [1, 3, 2], erased: 0 });
		expect(chainsAfter(6)).toMatchObject({ upIds: [1, 4, 5, 6, 2], downIds: [1, 3, 2], erased: 0 });
		expect(chainsAfter(8)).toMatchObject({ upIds: [1, 8, 2], erased: 3 });
		expect(chainsAfter(9)).toMatchObject({ upIds: [9, 8, 2], downIds: [9, 1, 3, 2], erased: 4 });
		expect(orient([-2, 5], [4, 8], [0, 6])).toBe(0); // the query is on the edge 9-8
	});
	it('guided exercise answers', () => {
		const run = (p: string, q: string) => {
			const r = insertDemo.parse({ p, q });
			if (!r.ok) throw new Error(r.error);
			const st = stepsOf(insertDemo, r.value, 'en');
			return { ans: st.at(-1)!.args!.ans, msg: st.at(-1)!.msg, erased: st.at(-1)!.state.stats![1].value, up: st.at(-1)!.state.panels![0].items.length, msgs: st.map((x) => x.msg) };
		};
		const pts = insertDemo.format(SAMPLE).p;
		expect(run(pts, '-1 2')).toMatchObject({ ans: 'NO', msg: 'q.low' });
		expect(run('0 0, 4 4, 2 2, 3 3', '1 1')).toMatchObject({ ans: 'YES', erased: 0, up: 2 });
		expect(run('0 0, 3 -3, 3 0, 3 3, 3 1', '3 2')).toMatchObject({ ans: 'YES', erased: 2, up: 2 });
		expect(run('-4 0, -3 3, -1 5, 1 5, 3 3, 4 0, 0 9', '-2 5')).toMatchObject({ erased: 2, up: 5, ans: 'YES' });
	});
	it('counterexample: deletion', () => {
		const d = deletion();
		expect(d.joined).toEqual([[-2, 5], [8, 0]]);
		expect(d.truth).toEqual([[-2, 5], [4, 5], [6, 3], [8, 0]]);
		expect(orient([-2, 5], [8, 0], [4, 5])).toBeGreaterThan(0);
		expect(orient([-2, 5], [8, 0], [6, 3])).toBeGreaterThan(0);
	});
	it('bridge example', () => {
		expect(bridgeSteps()).toEqual({ start: 0, case5: 2, last: 5, cases: ['c2', 'c5', 'c4', 'c4'] });
	});
	it('bounds', () => {
		const b = bounds();
		expect(b.cf).toBe(4n * 10n ** 12n);
		expect(b.template).toBe(4n * 10n ** 18n);
		expect(b.template < b.llmax).toBe(true);
		expect(b.heights < b.i128max).toBe(true);
		expect(b.rebuild(1e5)).toBe(2.5e9);
		expect(b.rebuild(1e3)).toBe(2.5e5);
		expect(b.rebuild(1e4)).toBe(2.5e7);
		expect(Math.round(b.chains(1e3) / 1e3)).toBe(20);
		expect(Math.round(b.chains(1e4) / 1e4)).toBe(27);
		expect(Math.round(b.chains(1e5) / 1e5)).toBe(33);
		expect(Math.round(b.chains(1e6) / 1e6)).toBe(40);
	});
});
