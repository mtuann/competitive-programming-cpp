/**
 * Topic City: pure layout math for the isometric curriculum city (TopicCity.astro renders it).
 * Areas run along the ground x axis, levels along the y axis (Level 0 at the front street, the last level at the
 * back), and every topic is one floor stacked on the lot of its area and level. Everything here is plain numbers,
 * so it is unit tested without Astro.
 */
import { areaCss } from '../../../lib/area-colors';

/** cos 30°: horizontal stretch of the isometric projection. */
export const COS30 = Math.sqrt(3) / 2;

export interface CityInput {
	areas: { area: string; title: string; href?: string }[];
	levels: { level: number; name: string }[];
	/** Every topic: its area, level, title and link, already in learning order inside each lot. */
	topics: { id: string; title: string; href: string; area: string; level: number }[];
}

export interface CityOptions {
	/** Pixels per lot (one ground cell). */
	cell: number;
	/** Side of a building as a fraction of a lot. */
	footprint: number;
	/** Height of one floor as a fraction of a lot. */
	floor: number;
	/** Margin of the plinth around the lots, in lots. */
	rim: number;
	/** Plinth thickness, in lots. */
	slab: number;
	/** Font size of the ground labels (px in the SVG). */
	font: number;
	/** Draw the painted ground labels (wide view). */
	labels: boolean;
}

export const DEFAULTS: CityOptions = { cell: 46, footprint: 0.6, floor: 0.25, rim: 0.42, slab: 0.22, font: 15, labels: true };

export type Pt = [number, number];

export interface Floor {
	id: string;
	title: string;
	href: string;
	area: string;
	level: number;
	/** 0 = ground floor. */
	index: number;
	/** Translate of the shared floor symbol. */
	at: Pt;
	/** Entrance delay in ms. */
	delay: number;
}

export interface Column {
	area: string;
	level: number;
	/** Ground cell: x = area index, y = row (0 = back). */
	x: number;
	y: number;
	floors: Floor[];
	/** Drop shadow on the ground (polygon points). */
	shadow: Pt[];
}

export interface GroundLabel {
	kind: 'area' | 'level';
	key: string;
	text: string;
	count: number;
	href?: string;
	/** SVG matrix(a b c d e f) that paints the text on the ground plane. */
	matrix: [number, number, number, number, number, number];
	anchor: 'start' | 'end';
}

export interface CityLayout {
	viewBox: [number, number, number, number];
	/** Box of the city without the painted labels, for the narrow crop. */
	cityBox: [number, number, number, number];
	/** Shared floor symbol faces, relative to its anchor. */
	symbol: { top: Pt[]; left: Pt[]; right: Pt[]; roof: Pt[]; windowsLeft: [Pt, Pt]; windowsRight: [Pt, Pt] };
	/** Highlight strips under each district (area) and street (level). */
	strips: { kind: 'area' | 'level'; key: string; points: Pt[] }[];
	plinth: { top: Pt[]; left: Pt[]; right: Pt[] };
	lots: { area: string; level: number; points: Pt[]; empty: boolean }[];
	/** Street lines between lots (pairs of points). */
	streets: [Pt, Pt][];
	columns: Column[];
	labels: GroundLabel[];
	/** Duration of the whole entrance, ms. */
	duration: number;
}

/** Ground point (x, y in lots, z up in lots) to screen, before the viewBox offset. */
export function iso(x: number, y: number, z: number, cell: number): Pt {
	return [(x - y) * COS30 * cell, (x + y) * 0.5 * cell - z * cell];
}

const round = (v: number) => Math.round(v * 100) / 100;
const r2 = (p: Pt): Pt => [round(p[0]), round(p[1])];

/** Points in SVG `points` syntax. */
export function pts(list: Pt[]): string {
	return list.map((p) => `${round(p[0])},${round(p[1])}`).join(' ');
}

/** Rough width of a label in px, for the viewBox (IBM Plex Sans averages about 0.56 em per character). */
export function textWidth(text: string, font: number): number {
	return text.length * font * 0.56;
}

/**
 * Painter's order: columns farther back (smaller x + y) first, so nearer buildings cover them.
 * Ties (same diagonal) never overlap because buildings are narrower than a lot.
 */
export function paintOrder<T extends { x: number; y: number }>(cols: T[]): T[] {
	return [...cols].sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
}

export function layoutCity(input: CityInput, opts: Partial<CityOptions> = {}): CityLayout {
	const o = { ...DEFAULTS, ...opts };
	const S = o.cell;
	const nx = input.areas.length;
	const ny = input.levels.length;
	const maxLevel = Math.max(...input.levels.map((l) => l.level));
	const rowOf = (level: number) => maxLevel - level; // Level 0 at the front (largest y).
	const m = (1 - o.footprint) / 2;
	const w = o.footprint;
	const h = o.floor;
	const P = (x: number, y: number, z: number) => iso(x, y, z, S);

	const symbol = {
		top: [P(0, 0, h), P(w, 0, h), P(w, w, h), P(0, w, h)].map(r2),
		left: [P(0, w, 0), P(w, w, 0), P(w, w, h), P(0, w, h)].map(r2),
		right: [P(w, 0, 0), P(w, w, 0), P(w, w, h), P(w, 0, h)].map(r2),
		roof: [P(0.1, 0.1, h), P(w - 0.1, 0.1, h), P(w - 0.1, w - 0.1, h), P(0.1, w - 0.1, h)].map(r2),
		windowsLeft: [r2(P(0.07, w, h * 0.5)), r2(P(w - 0.07, w, h * 0.5))] as [Pt, Pt],
		windowsRight: [r2(P(w, 0.07, h * 0.5)), r2(P(w, w - 0.07, h * 0.5))] as [Pt, Pt],
	};

	const x0 = -o.rim;
	const y0 = -o.rim;
	const x1 = nx + o.rim;
	const y1 = ny + o.rim;
	const plinth = {
		top: [P(x0, y0, 0), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0)],
		left: [P(x0, y1, 0), P(x1, y1, 0), P(x1, y1, -o.slab), P(x0, y1, -o.slab)],
		right: [P(x1, y0, 0), P(x1, y1, 0), P(x1, y1, -o.slab), P(x1, y0, -o.slab)],
	};

	const byCell = new Map<string, CityInput['topics']>();
	for (const t of input.topics) {
		const k = `${t.area}|${t.level}`;
		byCell.set(k, [...(byCell.get(k) ?? []), t]);
	}

	const lots: CityLayout['lots'] = [];
	const lotPad = 0.1;
	input.areas.forEach((a, x) =>
		input.levels.forEach((l) => {
			const y = rowOf(l.level);
			lots.push({
				area: a.area,
				level: l.level,
				points: [P(x + lotPad, y + lotPad, 0), P(x + 1 - lotPad, y + lotPad, 0), P(x + 1 - lotPad, y + 1 - lotPad, 0), P(x + lotPad, y + 1 - lotPad, 0)],
				empty: !byCell.has(`${a.area}|${l.level}`),
			});
		}),
	);

	const strips: CityLayout['strips'] = [
		...input.areas.map((a, x) => ({ kind: 'area' as const, key: a.area, points: [P(x + 0.04, 0.04, 0), P(x + 0.96, 0.04, 0), P(x + 0.96, ny - 0.04, 0), P(x + 0.04, ny - 0.04, 0)] })),
		...input.levels.map((l) => {
			const y = rowOf(l.level);
			return { kind: 'level' as const, key: String(l.level), points: [P(0.04, y + 0.04, 0), P(nx - 0.04, y + 0.04, 0), P(nx - 0.04, y + 0.96, 0), P(0.04, y + 0.96, 0)] };
		}),
	];

	const streets: [Pt, Pt][] = [];
	for (let x = 1; x < nx; x++) streets.push([P(x, y0 + 0.15, 0), P(x, y1 - 0.15, 0)]);
	for (let y = 1; y < ny; y++) streets.push([P(x0 + 0.15, y, 0), P(x1 - 0.15, y, 0)]);

	// Light comes from the back left, so shadows fall along +x (toward the front right).
	const shadowLen = 0.55;
	const cols: Column[] = [];
	input.areas.forEach((a, x) =>
		input.levels.forEach((l) => {
			const list = byCell.get(`${a.area}|${l.level}`);
			if (!list) return;
			const y = rowOf(l.level);
			const H = list.length * h;
			const len = H * shadowLen;
			cols.push({
				area: a.area,
				level: l.level,
				x,
				y,
				floors: list.map((t, i) => ({
					id: t.id,
					title: t.title,
					href: t.href,
					area: t.area,
					level: t.level,
					index: i,
					at: r2(P(x + m, y + m, i * h)),
					delay: 0,
				})),
				shadow: [P(x + m, y + m, 0), P(x + m + w + len, y + m, 0), P(x + m + w + len, y + m + w, 0), P(x + m, y + m + w, 0)].map(r2),
			});
		}),
	);
	const columns = paintOrder(cols);

	// Entrance: the city rises front row first (Level 0, where a student starts), then each street behind it;
	// inside a column, floors land bottom to top.
	const colStep = 70;
	const floorStep = 34;
	let duration = 0;
	const rowStart = new Map<number, number>();
	for (let row = ny - 1, t = 0; row >= 0; row--) {
		rowStart.set(row, t);
		const inRow = columns.filter((c) => c.y === row);
		const tallest = Math.max(0, ...inRow.map((c) => c.floors.length));
		t += Math.max(1, inRow.length) * colStep * 0.6 + tallest * floorStep * 0.35;
	}
	for (const c of columns) {
		const start = rowStart.get(c.y)! + c.x * colStep * 0.6;
		for (const f of c.floors) {
			f.delay = Math.round(start + f.index * floorStep);
			duration = Math.max(duration, f.delay);
		}
	}

	const labels: GroundLabel[] = [];
	const count = (pred: (t: CityInput['topics'][number]) => boolean) => input.topics.filter(pred).length;
	if (o.labels) {
		const gap = 0.32;
		input.areas.forEach((a, x) => {
			// Painted along -y (reading up and to the right), ending just off the front-left edge.
			const [ex, ey] = P(x + 0.5, y1 + gap, 0);
			labels.push({
				kind: 'area',
				key: a.area,
				text: a.title,
				count: count((t) => t.area === a.area),
				href: a.href,
				matrix: [COS30, -0.5, COS30, 0.5, ex, ey].map(round) as GroundLabel['matrix'],
				anchor: 'end',
			});
		});
		input.levels.forEach((l) => {
			const y = rowOf(l.level);
			// Painted along +x (reading down and to the right), starting just off the front-right edge.
			const [sx, sy] = P(x1 + gap, y + 0.5, 0);
			labels.push({
				kind: 'level',
				key: String(l.level),
				text: l.name,
				count: count((t) => t.level === l.level),
				matrix: [COS30, 0.5, -COS30, 0.5, sx, sy].map(round) as GroundLabel['matrix'],
				anchor: 'start',
			});
		});
	}

	// Bounds: plinth, tower tops, and the painted labels.
	const all: Pt[] = [...plinth.top, ...plinth.left, ...plinth.right];
	for (const c of columns) {
		const top = c.floors[c.floors.length - 1].at;
		all.push([top[0], top[1] - h * S - 4], [top[0] + 2 * w * COS30 * S, top[1]]);
		all.push(...c.shadow);
	}
	const box = (list: Pt[]) => {
		const xs = list.map((p) => p[0]);
		const ys = list.map((p) => p[1]);
		return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
	};
	const city = box(all);
	const withLabels = [...all];
	for (const lb of labels) {
		const len = textWidth(lb.text, o.font) + textWidth('000  ', o.font * 1.05);
		const [a, b, c, d, e, f] = lb.matrix;
		const along = lb.anchor === 'end' ? -len : len;
		// Text box corners in text space: baseline from 0 to `along`, glyphs from -font to +0.3 font.
		for (const [tx, ty] of [
			[0, -o.font],
			[along, -o.font],
			[0, o.font * 0.3],
			[along, o.font * 0.3],
		])
			withLabels.push([a * tx + c * ty + e, b * tx + d * ty + f]);
	}
	const full = box(withLabels);
	const pad = 8;
	const ox = -full[0] + pad;
	const oy = -full[1] + pad;
	const shift = (p: Pt): Pt => r2([p[0] + ox, p[1] + oy]);

	for (const c of columns) {
		c.shadow = c.shadow.map(shift);
		for (const f of c.floors) f.at = shift(f.at);
	}
	for (const lb of labels) {
		lb.matrix[4] = round(lb.matrix[4] + ox);
		lb.matrix[5] = round(lb.matrix[5] + oy);
	}
	return {
		viewBox: [0, 0, round(full[2] - full[0] + 2 * pad), round(full[3] - full[1] + 2 * pad)],
		cityBox: [round(city[0] + ox - pad), round(city[1] + oy - pad), round(city[2] - city[0] + 2 * pad), round(city[3] - city[1] + 2 * pad)],
		symbol,
		plinth: { top: plinth.top.map(shift), left: plinth.left.map(shift), right: plinth.right.map(shift) },
		lots: lots.map((l) => ({ ...l, points: l.points.map(shift) })),
		strips: strips.map((st) => ({ ...st, points: st.points.map(shift) })),
		streets: streets.map(([a, b]) => [shift(a), shift(b)]),
		columns,
		labels,
		duration,
	};
}

/** Mixes a hex color toward white (t > 0) or black (t < 0). */
export function shade(hex: string, t: number): string {
	const n = parseInt(hex.slice(1), 16);
	const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t)));
	return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** The three faces of a building in one base color: lit roof, front-left wall, shaded right wall. */
export function faces(hex: string) {
	return { top: shade(hex, 0.32), left: hex, right: shade(hex, -0.28), win: shade(hex, 0.55) };
}

/**
 * The faces of a building in an area color from the site palette (src/lib/area-colors.ts), as CSS: the same
 * lit roof / wall / shaded wall / window split as faces(), mixed in the browser so the city follows the theme.
 */
export function areaFaces(area: string) {
	// --tc-deep (set by TopicCity per theme) takes the light dark-theme pastels a little deeper for the walls.
	const c = `color-mix(in oklab, ${areaCss(area)}, black var(--tc-deep, 0%))`;
	const mix = (to: string, t: number) => `color-mix(in srgb, ${c}, ${to} ${Math.round(t * 100)}%)`;
	return { top: mix('white', 0.32), left: c, right: mix('black', 0.28), win: mix('white', 0.55), base: c };
}

/** Level colors: one hue, light (Level 0) to deep (Level 4). */
export const LEVEL_COLORS = ['#a9c3f0', '#7ea3e6', '#5a80d6', '#4560bd', '#36419a'];

export const levelColor = (level: number) => LEVEL_COLORS[Math.min(Math.max(level, 0), LEVEL_COLORS.length - 1)];
