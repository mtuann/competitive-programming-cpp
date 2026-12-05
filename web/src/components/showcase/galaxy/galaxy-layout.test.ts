import { describe, expect, it } from 'vitest';
import { ancestors, angleDelta, arcPath, isLowerHalf, layoutGalaxy, nearestPoint, polar, starSize, waveAt, WAVE_END, WAVE_START, type GalaxyChip } from './galaxy-layout';

const chip = (id: string, level: number, area: string, prereqs: string[] = [], depth = 0): GalaxyChip => ({
	id,
	title: id,
	href: `/${id}/`,
	fallback: false,
	level,
	area,
	prereqs,
	dependents: [],
	depth,
});

function sample(): GalaxyChip[] {
	const chips = [
		chip('a', 0, 'foundations'),
		chip('b', 0, 'foundations', ['a'], 1),
		chip('c', 1, 'graphs', ['b'], 2),
		chip('d', 1, 'graphs', ['c'], 3),
		chip('e', 2, 'graphs', ['d'], 4),
		chip('f', 2, 'dp', ['b'], 2),
		chip('g', 3, 'dp', ['f', 'e'], 5),
		chip('h', 1, 'greedy', ['a'], 1),
	];
	for (const c of chips) c.dependents = chips.filter((x) => x.prereqs.includes(c.id)).map((x) => x.id);
	return chips;
}
const ORDER = ['foundations', 'graphs', 'dp', 'greedy'];
const TAU = Math.PI * 2;

describe('geometry helpers', () => {
	it('measures angles clockwise from north', () => {
		const [x, y] = polar(10, Math.PI / 2);
		expect(x).toBeCloseTo(10);
		expect(y).toBeCloseTo(0);
		expect(polar(10, 0)[1]).toBeCloseTo(-10);
	});
	it('wraps angle differences into (-PI, PI]', () => {
		expect(angleDelta(0.1, TAU - 0.1)).toBeCloseTo(-0.2);
		expect(angleDelta(TAU - 0.1, 0.1)).toBeCloseTo(0.2);
	});
	it('flips labels only on the lower half', () => {
		expect(isLowerHalf(0.2)).toBe(false);
		expect(isLowerHalf(Math.PI)).toBe(true);
		expect(isLowerHalf(TAU - 0.2)).toBe(false);
	});
	it('draws arcs clockwise unless reversed', () => {
		expect(arcPath(100, 0, Math.PI / 2)).toBe('M0 -100A100 100 0 0 1 100 0');
		expect(arcPath(100, 0, Math.PI / 2, true)).toBe('M100 0A100 100 0 0 0 0 -100');
	});
	it('grows stars with dependents, capped', () => {
		expect(starSize(4)).toBeGreaterThan(starSize(1));
		expect(starSize(400)).toBe(9.5);
	});
});

describe('layoutGalaxy', () => {
	const layout = layoutGalaxy(sample(), ORDER);
	const star = (id: string) => layout.stars.find((s) => s.id === id)!;

	it('places every chip once and keeps one arc per prerequisite', () => {
		expect(layout.stars.map((s) => s.id).sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
		expect(layout.arcs).toHaveLength(8);
	});
	it('puts each level inside its band, Level 0 in the core', () => {
		for (const s of layout.stars) {
			const band = layout.bands.find((b) => b.level === s.level)!;
			expect(s.radius).toBeGreaterThanOrEqual(band.inner);
			expect(s.radius).toBeLessThanOrEqual(band.outer);
		}
		expect(layout.bands[0]).toMatchObject({ level: 0, inner: 0 });
		expect(layout.bands.at(-1)!.outer).toBe(layout.outer);
	});
	it('puts each star outside the core inside its area sector, sectors in order without overlap', () => {
		expect(layout.sectors.map((s) => s.area)).toEqual(ORDER);
		for (let i = 1; i < layout.sectors.length; i++) expect(layout.sectors[i].start).toBeGreaterThan(layout.sectors[i - 1].end);
		expect(layout.sectors.at(-1)!.end).toBeLessThan(TAU);
		for (const s of layout.stars.filter((x) => x.level > 0)) {
			const sec = layout.sectors.find((x) => x.area === s.area)!;
			expect(s.angle).toBeGreaterThanOrEqual(sec.start);
			expect(s.angle).toBeLessThanOrEqual(sec.end);
		}
	});
	it('reads chains outward: a deeper prerequisite chain in the same cell sits further out', () => {
		expect(star('d').radius).toBeGreaterThan(star('c').radius);
	});
	it('times the wave by distance from the center, and pulses go forward', () => {
		expect(star('a').wave).toBeGreaterThanOrEqual(WAVE_START);
		expect(star('g').wave).toBeCloseTo(WAVE_END, 2);
		expect(star('g').wave).toBeGreaterThan(star('e').wave);
		for (const a of layout.arcs) expect(a.t1).toBeGreaterThan(a.t0);
		expect(waveAt(0)).toBe(WAVE_START);
	});
	it('is deterministic and language independent in shape', () => {
		const again = layoutGalaxy(sample().map((c) => ({ ...c, title: `vi ${c.title}` })), ORDER);
		expect(again.stars.map((s) => [s.x, s.y])).toEqual(layout.stars.map((s) => [s.x, s.y]));
	});
	it('appends areas missing from the order', () => {
		const l = layoutGalaxy([...sample(), chip('z', 1, 'zeta')], ORDER);
		expect(l.sectors.at(-1)!.area).toBe('zeta');
	});
});

describe('ancestors', () => {
	it('walks the chain transitively', () => {
		const chips = sample();
		const pre = (id: string) => chips.find((c) => c.id === id)?.prereqs ?? [];
		const dep = (id: string) => chips.find((c) => c.id === id)?.dependents ?? [];
		expect([...ancestors('g', pre)].sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
		expect([...ancestors('c', dep)].sort()).toEqual(['d', 'e', 'g']);
		expect(ancestors('a', pre).size).toBe(0);
	});
});

describe('nearestPoint', () => {
	const pts: [number, number][] = [
		[0, 0],
		[10, 0],
		[100, 100],
	];
	it('picks the closest point within reach', () => {
		expect(nearestPoint(pts, 7, 1, 24)).toBe(1);
		expect(nearestPoint(pts, 2, -3, 24)).toBe(0);
		expect(nearestPoint(pts, 90, 95, 24)).toBe(2);
	});
	it('returns -1 when nothing is within reach', () => {
		expect(nearestPoint(pts, 50, 50, 24)).toBe(-1);
		expect(nearestPoint([], 0, 0, 24)).toBe(-1);
	});
});
