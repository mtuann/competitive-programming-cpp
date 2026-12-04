import { describe, expect, it } from 'vitest';
import { COS30, LEVEL_COLORS, areaFaces, faces, iso, layoutCity, paintOrder, shade, type CityInput } from './city-layout';

const input: CityInput = {
	areas: [
		{ area: 'foundations', title: 'Foundations', href: '/f/' },
		{ area: 'graphs', title: 'Graphs', href: '/g/' },
		{ area: 'dp', title: 'Dynamic Programming' },
	],
	levels: [0, 1, 2].map((level) => ({ level, name: `L${level}` })),
	topics: [
		{ id: 'a', title: 'A', href: '/a/', area: 'foundations', level: 0 },
		{ id: 'b', title: 'B', href: '/b/', area: 'foundations', level: 0 },
		{ id: 'c', title: 'C', href: '/c/', area: 'graphs', level: 2 },
		{ id: 'd', title: 'D', href: '/d/', area: 'dp', level: 1 },
		{ id: 'e', title: 'E', href: '/e/', area: 'graphs', level: 2 },
		{ id: 'f', title: 'F', href: '/f2/', area: 'graphs', level: 2 },
	],
};

describe('iso', () => {
	it('projects the ground axes at ±30° and z straight up', () => {
		expect(iso(1, 0, 0, 10)).toEqual([COS30 * 10, 5]);
		expect(iso(0, 1, 0, 10)).toEqual([-COS30 * 10, 5]);
		expect(iso(0, 0, 1, 10)).toEqual([0, -10]);
	});
});

describe('layoutCity', () => {
	const city = layoutCity(input);

	it('stacks one floor per topic, in input order, on the lot of its area and level', () => {
		expect(city.columns.map((c) => c.floors.length).sort()).toEqual([1, 2, 3]);
		const graphs = city.columns.find((c) => c.area === 'graphs')!;
		expect(graphs.floors.map((f) => f.id)).toEqual(['c', 'e', 'f']);
		expect(graphs.x).toBe(1);
		// Level 0 is the front street (largest y); the top level is the back street (y = 0).
		expect(graphs.y).toBe(0);
		expect(city.columns.find((c) => c.area === 'foundations')!.y).toBe(2);
		// Floors go straight up by one floor height each.
		const [f0, f1] = graphs.floors.map((f) => f.at);
		expect(f1[0]).toBeCloseTo(f0[0]);
		expect(f0[1] - f1[1]).toBeCloseTo(46 * 0.25, 1);
	});

	it('marks lots without topics as empty and keeps one lot per area and level', () => {
		expect(city.lots).toHaveLength(9);
		expect(city.lots.filter((l) => !l.empty)).toHaveLength(3);
	});

	it('paints back columns before front ones', () => {
		const sums = city.columns.map((c) => c.x + c.y);
		expect(sums).toEqual([...sums].sort((a, b) => a - b));
		expect(paintOrder([{ x: 2, y: 2 }, { x: 0, y: 1 }, { x: 1, y: 0 }])).toEqual([{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 2, y: 2 }]);
	});

	it('lands the floors of a building bottom to top, the front street first', () => {
		for (const c of city.columns) for (let i = 1; i < c.floors.length; i++) expect(c.floors[i].delay).toBeGreaterThan(c.floors[i - 1].delay);
		const front = city.columns.find((c) => c.level === 0)!;
		const back = city.columns.find((c) => c.level === 2)!;
		expect(front.floors[0].delay).toBeLessThan(back.floors[0].delay);
		expect(city.duration).toBe(Math.max(...city.columns.flatMap((c) => c.floors.map((f) => f.delay))));
	});

	it('labels every area and level with its topic count', () => {
		const area = city.labels.filter((l) => l.kind === 'area');
		const level = city.labels.filter((l) => l.kind === 'level');
		expect(area.map((l) => [l.key, l.count])).toEqual([['foundations', 2], ['graphs', 3], ['dp', 1]]);
		expect(level.map((l) => [l.key, l.count])).toEqual([['0', 2], ['1', 1], ['2', 3]]);
		expect(layoutCity(input, { labels: false }).labels).toEqual([]);
	});

	it('keeps everything inside the viewBox, and the city box inside it', () => {
		const [, , w, h] = city.viewBox;
		const inside = ([x, y]: [number, number]) => x >= 0 && y >= 0 && x <= w && y <= h;
		for (const c of city.columns) {
			for (const f of c.floors) expect(inside(f.at)).toBe(true);
			for (const p of c.shadow) expect(inside(p)).toBe(true);
		}
		for (const p of [...city.plinth.top, ...city.plinth.left, ...city.plinth.right]) expect(inside(p)).toBe(true);
		const [cx, cy, cw, ch] = city.cityBox;
		expect(cx).toBeGreaterThanOrEqual(-1);
		expect(cy).toBeGreaterThanOrEqual(-1);
		expect(cx + cw).toBeLessThanOrEqual(w + 1);
		expect(cy + ch).toBeLessThanOrEqual(h + 1);
		// Without labels the city box is the whole picture (up to padding).
		const bare = layoutCity(input, { labels: false });
		expect(bare.cityBox[2]).toBeCloseTo(bare.viewBox[2], 0);
	});
});

describe('colors', () => {
	it('shades toward white and black', () => {
		expect(shade('#808080', 1)).toBe('#ffffff');
		expect(shade('#808080', -1)).toBe('#000000');
		expect(shade('#2f7fd8', 0)).toBe('#2f7fd8');
	});

	it('lights the roof most and the right wall least', () => {
		const lum = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
		for (const hex of LEVEL_COLORS) {
			const f = faces(hex);
			expect(lum(f.top)).toBeGreaterThan(lum(f.left));
			expect(lum(f.left)).toBeGreaterThan(lum(f.right));
		}
	});

	it('takes area colors from the site palette', () => {
		const f = areaFaces('graphs');
		expect(f.left).toContain('var(--area-graphs, ');
		expect(f.top).toContain('white 32%');
		expect(f.right).toContain('black 28%');
	});
});
