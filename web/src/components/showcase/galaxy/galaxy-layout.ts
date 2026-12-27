/**
 * "Algorithm Galaxy": pure polar layout of the algorithm map (no DOM, no Astro), so it can be unit tested.
 *
 * - radius by level: Level 0 is a small spiral at the center (the shared core), Levels 1..n are concentric bands;
 * - angle by area: each area owns a sector, sized by how many topics it has outside the core;
 * - inside one sector and band, topics sit on up to three sub-orbits by prerequisite depth, so chains read outward,
 *   and each sub-orbit is ordered by where its prerequisites are, which keeps arcs short and mostly uncrossed;
 * - star size grows with the number of topics that build on it.
 *
 * Coordinates: the center is (0, 0); angles are radians clockwise from "north" (the top of the picture).
 */

export interface GalaxyChip {
	id: string;
	title: string;
	href: string;
	fallback: boolean;
	level: number;
	area: string;
	prereqs: string[];
	dependents: string[];
	depth: number;
}

export interface GalaxyOptions {
	/** Radius of the outermost band edge (the rim starts just outside it). */
	outer?: number;
	/** Outer radius of the Level 0 core. */
	core?: number;
	/** Free wedge at the top (radians) where the orbit labels sit. */
	gap?: number;
	/** Gap between neighboring sectors (radians). */
	sectorGap?: number;
	/** Half of the arc (radians, around north) that the painted name of a level takes on its orbit; stars stay out of it. */
	labelHalf?: (level: number) => number;
}

export interface Star extends GalaxyChip {
	areaIndex: number;
	x: number;
	y: number;
	/** Polar position. */
	angle: number;
	radius: number;
	/** Drawn radius of the star. */
	size: number;
	/** When the learning wave reaches this star, 0..1 of the loop. */
	wave: number;
}

export interface Arc {
	from: string;
	to: string;
	/** SVG path data (one quadratic curve). */
	d: string;
	/** Area index of the prerequisite (the pulse color). */
	areaIndex: number;
	/** Pulse start and end, as fractions of the loop. */
	t0: number;
	t1: number;
}

export interface Sector {
	area: string;
	index: number;
	start: number;
	end: number;
	mid: number;
	count: number;
}

export interface Band {
	level: number;
	inner: number;
	outer: number;
}

export interface GalaxyLayout {
	stars: Star[];
	arcs: Arc[];
	sectors: Sector[];
	bands: Band[];
	outer: number;
}

const TAU = Math.PI * 2;

/** Size of the level names (units of the 1000-unit picture): about 12 px in the homepage hero on a laptop. */
export const ORBIT_FONT = 21;
/** Height of their capitals. */
const ORBIT_CAP = ORBIT_FONT * 0.75;
/** Baseline radius of a level's name. It rises outward; the last one stays inside its orbit, away from the rim. */
export const orbitLabelRadius = (band: Band, last: boolean): number => (last ? band.outer - ORBIT_CAP - 5 : band.outer - 3.6);

/** Point at radius r and angle a (clockwise from north). */
export function polar(r: number, a: number): [number, number] {
	return [r * Math.sin(a), -r * Math.cos(a)];
}

/** Signed smallest angle from a to b, in (-PI, PI]. */
export function angleDelta(a: number, b: number): number {
	let d = (b - a) % TAU;
	if (d > Math.PI) d -= TAU;
	if (d <= -Math.PI) d += TAU;
	return d;
}

const round = (v: number) => Math.round(v * 10) / 10;

/** Small deterministic hash in [0, 1) so the layout jitters the same way on every build. */
export function hash01(s: string): number {
	let h = 2166136261;
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return ((h >>> 0) % 100000) / 100000;
}

/**
 * Circular arc path of radius r from angle a0 to a1 (clockwise). `reverse` draws it counterclockwise from a1 to a0,
 * which keeps text on the lower half of the picture upright.
 */
export function arcPath(r: number, a0: number, a1: number, reverse = false): string {
	const [sx, sy] = polar(r, reverse ? a1 : a0);
	const [ex, ey] = polar(r, reverse ? a0 : a1);
	const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
	return `M${round(sx)} ${round(sy)}A${r} ${r} 0 ${large} ${reverse ? 0 : 1} ${round(ex)} ${round(ey)}`;
}

/** True when text along an arc centered at angle `mid` would be upside down (lower half of the circle). */
export function isLowerHalf(mid: number): boolean {
	const a = ((mid % TAU) + TAU) % TAU;
	return a > Math.PI / 2 && a < (3 * Math.PI) / 2;
}

/** Star radius from the number of topics that build on it. */
export function starSize(dependents: number): number {
	return round(Math.min(9.5, 2.4 + 1.3 * Math.sqrt(dependents)));
}

export function layoutGalaxy(chips: GalaxyChip[], areaOrder: string[], options: GalaxyOptions = {}): GalaxyLayout {
	const outer = options.outer ?? 432;
	const core = options.core ?? 100;
	const gap = options.gap ?? 0.2;
	const sectorGap = options.sectorGap ?? 0.035;

	const areas = areaOrder.filter((a) => chips.some((c) => c.area === a));
	for (const c of chips) if (!areas.includes(c.area)) areas.push(c.area);
	const minLevel = Math.min(...chips.map((c) => c.level));
	const levels = [...new Set(chips.map((c) => c.level))].sort((a, b) => a - b);
	const outerLevels = levels.filter((l) => l !== minLevel);

	// Sectors: weight = topics outside the core + a floor, so a tiny area still gets a readable wedge.
	const weight = areas.map((a) => 3 + chips.filter((c) => c.area === a && c.level !== minLevel).length);
	const total = weight.reduce((s, w) => s + w, 0);
	const usable = TAU - gap - sectorGap * (areas.length - 1);
	const sectors: Sector[] = [];
	let at = gap / 2;
	areas.forEach((area, index) => {
		const span = (usable * weight[index]) / total;
		sectors.push({ area, index, start: at, end: at + span, mid: at + span / 2, count: chips.filter((c) => c.area === area).length });
		at += span + sectorGap;
	});

	// Bands: the core, then equal bands out to `outer`.
	const bandWidth = outerLevels.length ? (outer - core) / outerLevels.length : 0;
	const bands: Band[] = [{ level: minLevel, inner: 0, outer: core }];
	outerLevels.forEach((level, i) => bands.push({ level, inner: core + i * bandWidth, outer: core + (i + 1) * bandWidth }));

	const placed = new Map<string, Star>();
	const make = (c: GalaxyChip, radius: number, angle: number): Star => {
		const [x, y] = polar(radius, angle);
		const star: Star = {
			...c,
			areaIndex: areas.indexOf(c.area),
			x: round(x),
			y: round(y),
			angle,
			radius,
			size: starSize(c.dependents.length),
			wave: 0,
		};
		placed.set(c.id, star);
		return star;
	};

	// Core: a short spiral in learning order (the order chips arrive in), starting at the top.
	const coreChips = chips.filter((c) => c.level === minLevel);
	coreChips.forEach((c, i) => {
		const n = coreChips.length;
		const f = n === 1 ? 0 : i / (n - 1);
		const r = n === 1 ? 0 : core * (0.26 + 0.56 * f);
		make(c, r, (i / n) * TAU * 0.92 + 0.15);
	});

	// Under a level's painted name a star moves off the letters: outward below the next level, inward for the last one.
	const lastBand = bands[bands.length - 1];
	const clearOfNames = (band: Band, radius: number, angle: number, size: number): number => {
		if (!options.labelHalf) return radius;
		const off = Math.abs(angleDelta(0, angle));
		const inner = bands[bands.indexOf(band) - 1];
		const under = (b: Band) => off < options.labelHalf!(b.level) + (size + 3) / b.outer;
		let r = radius;
		if (under(inner)) r = Math.max(r, orbitLabelRadius(inner, false) + ORBIT_CAP + size + 3);
		if (band === lastBand && under(band)) r = Math.min(r, orbitLabelRadius(band, true) - size - 4);
		return r;
	};

	for (const band of bands.slice(1)) {
		// More room on the outer side of each band: the orbit label runs there.
		const lo = band.inner + Math.min(12, bandWidth * 0.14);
		const hi = band.outer - Math.min(27, bandWidth * 0.32);
		for (const sector of sectors) {
			const cell = chips.filter((c) => c.level === band.level && c.area === sector.area);
			if (!cell.length) continue;
			const depths = [...new Set(cell.map((c) => c.depth))].sort((a, b) => a - b);
			const rows = Math.min(depths.length, 3);
			const rowOf = (c: GalaxyChip) => Math.floor((depths.indexOf(c.depth) * rows) / depths.length);
			for (let row = 0; row < rows; row++) {
				const members = cell.filter((c) => rowOf(c) === row);
				// Barycenter of already placed prerequisites; members without any keep their learning order.
				const bary = (c: GalaxyChip) => {
					const ps = c.prereqs.map((p) => placed.get(p)).filter((s): s is Star => !!s);
					if (!ps.length) return undefined;
					const v = ps.reduce((acc, s) => [acc[0] + Math.sin(s.angle), acc[1] + Math.cos(s.angle)], [0, 0]);
					let a = Math.atan2(v[0], v[1]);
					if (a < 0) a += TAU;
					// Clamp into the sector so far-away prerequisites only nudge the order.
					return Math.min(Math.max(a, sector.start), sector.end);
				};
				const order = members.map((c, i) => ({ c, i, b: bary(c) }));
				order.sort((p, q) => (p.b ?? sector.mid) - (q.b ?? sector.mid) || p.i - q.i);
				const r = rows === 1 ? (lo + hi) / 2 : lo + ((hi - lo) * row) / (rows - 1);
				const span = sector.end - sector.start;
				const inset = Math.min(span * 0.08, 0.05);
				const slot = (span - 2 * inset) / order.length;
				const crowded = slot * r < 30;
				order.forEach(({ c }, i) => {
					const jitterA = (hash01(c.id) - 0.5) * slot * 0.35;
					const jitterR = (hash01(`${c.id}#r`) - 0.5) * 8 + (crowded ? (i % 2 ? 1 : -1) * Math.min(10, (hi - lo) / 6) : 0);
					const angle = sector.start + inset + (i + 0.5) * slot + jitterA;
					make(c, clearOfNames(band, Math.min(Math.max(r + jitterR, lo - 4), hi + 3), angle, starSize(c.dependents.length)), angle);
				});
			}
		}
	}

	// Learning wave: arrival time grows with the distance from the center.
	const maxR = Math.max(1, ...[...placed.values()].map((s) => s.radius));
	const stars = chips.map((c) => placed.get(c.id)!).filter(Boolean);
	for (const s of stars) s.wave = Math.round(1000 * waveAt(s.radius / maxR)) / 1000;

	const arcs: Arc[] = [];
	for (const s of stars)
		for (const p of s.prereqs) {
			const from = placed.get(p);
			if (!from) continue;
			arcs.push({ from: p, to: s.id, d: arcD(from, s), areaIndex: from.areaIndex, ...pulseWindow(from.wave, s.wave) });
		}

	return { stars, arcs, sectors, bands, outer };
}

/** The learning wave leaves the center at WAVE_START and reaches the outermost star at WAVE_END (fractions of the loop). */
export const WAVE_START = 0.04;
export const WAVE_END = 0.7;
/** Time the wave reaches relative radius f (0 = center, 1 = outermost star). */
export function waveAt(f: number): number {
	return WAVE_START + (WAVE_END - WAVE_START) * f;
}

/** A pulse leaves a prerequisite when the wave reaches it and arrives with the wave (at least a short hop, before the loop ends). */
export function pulseWindow(fromWave: number, toWave: number): { t0: number; t1: number } {
	return { t0: fromWave, t1: Math.min(Math.max(toWave, fromWave + 0.08), 0.99) };
}

/** Soft curve between two stars: a quadratic through a midpoint that is pulled toward the center for wide turns. */
export function arcD(a: { radius: number; angle: number; x: number; y: number }, b: { radius: number; angle: number; x: number; y: number }): string {
	const delta = angleDelta(a.angle, b.angle);
	const turn = Math.abs(delta) / Math.PI;
	const mean = (a.radius + b.radius) / 2;
	const sameRing = Math.abs(a.radius - b.radius) < 40;
	const rm = mean * (1 - 0.55 * turn) - (sameRing ? Math.min(30, mean * 0.12) : 0);
	const [mx, my] = polar(Math.max(rm, 8), a.angle + delta / 2);
	const qx = 2 * mx - (a.x + b.x) / 2;
	const qy = 2 * my - (a.y + b.y) / 2;
	return `M${round(a.x)} ${round(a.y)}Q${round(qx)} ${round(qy)} ${round(b.x)} ${round(b.y)}`;
}

/** Every prerequisite of `id`, transitively (not including `id`). */
export function ancestors(id: string, prereqs: (id: string) => string[]): Set<string> {
	const seen = new Set<string>();
	const stack = [...prereqs(id)];
	while (stack.length) {
		const x = stack.pop()!;
		if (seen.has(x) || x === id) continue;
		seen.add(x);
		stack.push(...prereqs(x));
	}
	return seen;
}

/**
 * Index of the point nearest to (x, y) within `max` (same units, e.g. CSS pixels), or -1. Touch taps on the galaxy
 * pick a star this way: the dots are 5-16 px wide, so a tap selects the closest star within a finger's reach.
 */
export function nearestPoint(points: readonly (readonly [number, number])[], x: number, y: number, max: number): number {
	let best = -1;
	let bestD = max * max;
	points.forEach(([px, py], i) => {
		const d = (px - x) ** 2 + (py - y) ** 2;
		if (d <= bestD) {
			best = i;
			bestD = d;
		}
	});
	return best;
}
