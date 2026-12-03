import { describe, expect, it } from 'vitest';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { format } from '../kit/types';
import { brutePip } from '../engines/geometry/demos/point-in-polygon';
import { bruteTwiceArea } from '../engines/geometry/demos/shoelace';
import { randomStarPolygon, randPt } from '../engines/geometry/demos/points';
import { isSimplePolygon, onSegment, type Pt } from '../engines/geometry/types';
import {
	areaDemo,
	boundaryPoints,
	closedRuleCrossings,
	closedRuleFigure,
	COMB,
	convexFigure,
	convexLocate,
	DIAMOND,
	fanOverview,
	HEX,
	HEX_Q,
	pipPageDemo,
	QUERIES,
	rayCast,
	SAMPLE,
	SCALE,
	shoelaceTerms,
	spiralNumbers,
	STAR,
	starFigure,
	twiceArea,
	W,
	windingNumber,
} from './figures';

const caption = (demo: { messages: Record<'en' | 'vi', Record<string, string>> }, s: { msg: string; vars?: object; args?: object }, lang: 'en' | 'vi' = 'en') =>
	format(demo.messages[lang][s.msg], { ...(s.vars as Record<string, string | number>), ...(s.args as Record<string, string | number>) });

describe('worked example: Polygon Area (CSES 2191 sample)', () => {
	it('terms -2, 14, 7, -3; 2A = 16 (sample output); area 8', () => {
		expect(shoelaceTerms(SAMPLE)).toEqual([-2, 14, 7, -3]);
		expect(twiceArea(SAMPLE)).toBe(16);
		expect(bruteTwiceArea(SAMPLE)).toBe(16);
	});
	it('step figures: after edge 0 area2 = -2, after edge 1 area2 = 12, final 16 counter-clockwise', () => {
		const st = stepsOf(areaDemo, SAMPLE, 'en');
		expect(st.length).toBe(6);
		expect(st[W.afterEdge0].vars).toMatchObject({ i: 0, j: 1, term: -2, area2: -2 });
		expect(st[W.afterEdge1].vars).toMatchObject({ i: 1, j: 2, term: 14, area2: 12 });
		expect(st.at(W.areaDone)!.msg).toBe('done.ccw');
		expect(st.at(W.areaDone)!.vars).toMatchObject({ area2: 16, area: '8.0' });
	});
	it('reversed order gives -16 (guided exercise 1); a shift by (2, 2) keeps 16 with other terms (exercise 2)', () => {
		const rev = [...SAMPLE].reverse();
		expect(twiceArea(rev)).toBe(-16);
		expect(stepsOf(areaDemo, rev, 'en').at(-1)!.msg).toBe('done.cw');
		const sh: Pt[] = SAMPLE.map(([x, y]) => [x + 2, y + 2]);
		expect(shoelaceTerms(sh)).toEqual([-6, 22, 9, -9]);
		expect(twiceArea(sh)).toBe(16);
	});
	it('Pick on the sample: B = 6, I = 6 (2A = 2I + B - 2)', () => {
		expect(boundaryPoints(SAMPLE)).toBe(6);
		let I = 0;
		let B = 0;
		for (let x = 0; x <= 5; x++)
			for (let y = 0; y <= 6; y++) {
				const r = brutePip(SAMPLE, [x, y]);
				if (r === 1) B++;
				else if (r === 2) I++;
			}
		expect([I, B]).toEqual([6, 6]);
		expect(2 * I + B - 2).toBe(16);
	});
	it('centroid formula equals the fan-of-triangles centroid', () => {
		const A2 = twiceArea(SAMPLE);
		let cx = 0;
		let cy = 0;
		SAMPLE.forEach((a, i) => {
			const b = SAMPLE[(i + 1) % 4];
			const t = a[0] * b[1] - a[1] * b[0];
			cx += (a[0] + b[0]) * t;
			cy += (a[1] + b[1]) * t;
		});
		cx /= 3 * A2;
		cy /= 3 * A2;
		// triangles p0, p_i, p_(i+1)
		let sx = 0;
		let sy = 0;
		let sa = 0;
		for (let i = 1; i + 1 < 4; i++) {
			const [a, b, c] = [SAMPLE[0], SAMPLE[i], SAMPLE[i + 1]];
			const t = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
			sx += (t * (a[0] + b[0] + c[0])) / 3;
			sy += (t * (a[1] + b[1] + c[1])) / 3;
			sa += t;
		}
		expect(cx).toBeCloseTo(sx / sa, 12);
		expect(cy).toBeCloseTo(sy / sa, 12);
		expect(cx * 24).toBeCloseTo(55, 9); // centroid (55/24, 35/12)
		expect(cy * 12).toBeCloseTo(35, 9);
	});
});

describe('worked example: Point in Polygon (CSES 2192 sample)', () => {
	it('INSIDE, OUTSIDE, BOUNDARY; crossings 1, 0', () => {
		expect(QUERIES.map((q) => rayCast(SAMPLE, q))).toEqual([
			{ result: 2, crossings: 1 },
			{ result: 0, crossings: 0 },
			{ result: 1, crossings: 1 },
		]);
		expect(QUERIES.map((q) => brutePip(SAMPLE, q))).toEqual([2, 0, 1]);
	});
	it('(2, 3): edges skip, cross, skip, miss; 6 steps', () => {
		const st = stepsOf(pipPageDemo, { poly: SAMPLE, q: [2, 3] as Pt }, 'en');
		expect(st.map((s) => s.msg)).toEqual(['init', 'skip', 'cross', 'skip', 'miss', 'in']);
		expect(st[2].args).toMatchObject({ cr: 5 });
		expect(st[4].args).toMatchObject({ cr: 3 });
	});
	it('(3, 1): every edge skipped, 0 crossings; (1, 3): boundary at edge 3 -> 0', () => {
		expect(stepsOf(pipPageDemo, { poly: SAMPLE, q: [3, 1] as Pt }, 'en').map((s) => s.msg)).toEqual(['init', 'skip', 'skip', 'skip', 'skip', 'out']);
		const b = stepsOf(pipPageDemo, { poly: SAMPLE, q: [1, 3] as Pt }, 'en');
		expect(b.at(-1)!.msg).toBe('boundary');
		expect(b.at(-1)!.vars).toMatchObject({ i: 3 });
		expect(b.length).toBe(5);
	});
	it('guided exercise: (4, 2) is boundary at edge 0; (0, 2) has 2 crossings (edges 0 and 3); the diamond centre 1 crossing', () => {
		const v = stepsOf(pipPageDemo, { poly: SAMPLE, q: [4, 2] as Pt }, 'en');
		expect(v.at(-1)!.msg).toBe('boundary');
		expect(v.at(-1)!.vars).toMatchObject({ i: 0 });
		const o = stepsOf(pipPageDemo, { poly: SAMPLE, q: [0, 2] as Pt }, 'en');
		expect(o.map((s) => s.msg)).toEqual(['init', 'cross', 'skip', 'skip', 'cross', 'out']);
		expect(rayCast(DIAMOND, [0, 0])).toEqual({ result: 2, crossings: 1 });
		expect(rayCast(SAMPLE, [3, 4])).toEqual({ result: 2, crossings: 1 });
	});
	it('idea figure: the comb from (4, 3) has 5 crossings, inside', () => {
		expect(rayCast(COMB, [4, 3])).toEqual({ result: 2, crossings: 5 });
		expect(stepsOf(pipPageDemo, { poly: COMB, q: [4, 3] as Pt }, 'en').at(-1)!.vars).toMatchObject({ crossings: 5, result: 2 });
	});
});

describe('counterexample and variants', () => {
	it('closed rule counts the diamond vertex twice: 2 crossings', () => {
		expect(closedRuleCrossings(DIAMOND, [0, 0])).toBe(2);
		const s = stepsOf(closedRuleFigure, null, 'en')[0];
		expect(caption(closedRuleFigure, s)).toContain('2 crossings');
	});
	it('pentagram: 2 crossings (parity: outside) but winding number 2; a tip point has winding 1', () => {
		expect(rayCast(STAR, [0, 0])).toEqual({ result: 0, crossings: 2 });
		expect(Math.abs(windingNumber(STAR, [0, 0]))).toBe(2);
		expect(Math.abs(windingNumber(STAR, [0, 6]))).toBe(1);
		expect(rayCast(STAR, [0, 6]).result).toBe(2);
		expect(caption(starFigure, stepsOf(starFigure, null, 'en')[0])).toContain('crosses 2 edges');
	});
	it('winding number agrees with parity on simple polygons', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 150; k++) {
			const p = randomStarPolygon(rnd, 4 + (k % 5), isSimplePolygon);
			for (let t = 0; t < 30; t++) {
				const q = randPt(rnd, 9);
				if (p.some((a, i) => onSegment(a, p[(i + 1) % p.length], q))) continue;
				expect(windingNumber(p, q) !== 0).toBe(rayCast(p, q).result === 2);
				expect(rayCast(p, q).result).toBe(brutePip(p, q));
			}
		}
	});
	it('convex: probes p3, p2, wedge p0, p2, p3, inside; agrees with ray casting', () => {
		expect(convexLocate(HEX, HEX_Q)).toEqual({ lo: 2, result: 2, probes: [3, 2] });
		for (let x = -7; x <= 7; x++) for (let y = -5; y <= 5; y++) expect(convexLocate(HEX, [x, y]).result).toBe(rayCast(HEX, [x, y]).result);
		expect(caption(convexFigure, stepsOf(convexFigure, null, 'en')[0])).toContain('probes p3, p2');
	});
	it('overview caption: -2 + 14 + 7 - 3 = 16, area 8', () => {
		const s = stepsOf(fanOverview, null, 'en')[0];
		expect(caption(fanOverview, s)).toContain('−2'.replace('−', '-') + ' + 14 + 7 − 3 = 16');
		expect(caption(fanOverview, s)).toContain('area = 16 / 2 = 8');
		for (const d of [fanOverview, closedRuleFigure, starFigure, convexFigure])
			expect(Object.keys(d.messages.vi).sort()).toEqual(Object.keys(d.messages.en).sort());
	});
});

describe('How Far It Scales', () => {
	it('spiral: 18 vertices, 2A = 1.47e18, running sum peaks at 1.438e19 > LLONG_MAX', () => {
		const s = spiralNumbers();
		expect(s.n).toBe(18);
		expect(s.area2).toBe(1_470_000_000_000_000_000n);
		expect(s.peak).toBe(14_380_000_000_000_000_000n);
		expect(s.peak > s.llMax).toBe(true);
		expect(s.llMax).toBe(9_223_372_036_854_775_807n);
	});
	it('bounds and sizes', () => {
		const C = 1_000_000_000n;
		expect(2n * C * C).toBe(BigInt(SCALE.termMax));
		expect(2n * (2n * C) * (2n * C)).toBe(BigInt(SCALE.area2Max));
		expect(SCALE.crossMax).toBe(4e18);
		// largest C with 4C^2 <= LLONG_MAX (orientation, shared tail)
		const lim = 1_518_500_249n;
		expect(4n * lim * lim <= 2n ** 63n - 1n && 4n * (lim + 1n) * (lim + 1n) > 2n ** 63n - 1n).toBe(true);
		expect(SCALE.polygonBytes).toBe(16000);
		expect(SCALE.edgeTests).toBe(1e6);
		expect(SCALE.bigQueries).toBe(1e10);
		expect(SCALE.convexSteps).toBe(1.7e6);
	});
});

describe('players', () => {
	it('area player contract', () => checkDemoContract(expect, areaDemo, { minSteps: 4 }));
	it('pip player contract', () => checkDemoContract(expect, pipPageDemo, { minSteps: 4 }));
});
