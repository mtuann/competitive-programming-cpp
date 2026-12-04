/**
 * Data shaping of the three contest data visuals (build-time SVG, no client JS except the CSES progress dots).
 * Pure functions over the JSON files in data/; contest-data.test.ts checks them.
 *
 *   BalloonWall   ICPC World Finals / ICPC APC: one row per contest, one balloon per problem, fill = share of teams
 *                 that solved it (difficulty "teams-solved" in data/contests/<series>.json)
 *   IoiSkyline    IOI: one small skyline per year, one bar per task, height = average score of all contestants
 *                 (difficulty "ioi-average" in data/contests/ioi.json)
 *   CsesMosaic    CSES Problem Set: one tile per task, grouped by CSES section, colored by the topic area
 *                 (data/cses-index.json), solid when the site has a solved note for it
 */

export type Lang = 'en' | 'vi';

/** The part of data/contests/<series>.json these visuals read. */
export interface ContestFile {
	series: string;
	short: string;
	difficulty: string;
	editions: { year: number; key?: string; season?: number; label: string; rounds: { id: string; label: string }[] }[];
	problems: { id: string; year: number; round: string; number: number | string; letter?: string; name: string; difficulty?: Record<string, number> }[];
}

// ---------- number formatting ----------------------------------------------------------------------------------

/** One decimal, comma in Vietnamese: 93.4 / 93,4. */
export function dec(x: number, lang: Lang, digits = 1): string {
	const s = x.toFixed(digits);
	return lang === 'vi' ? s.replace('.', ',') : s;
}

// ---------- 1. balloon wall --------------------------------------------------------------------------------------

export interface Balloon {
	letter: string;
	name: string;
	solved: number;
	teams: number;
	/** solved / teams, 0..1 */
	share: number;
}

export interface BalloonRow {
	/** Edition key (2024a) or year. */
	key: string;
	/** "WF 2023", "APC 2026": the contest's own name, without the host. */
	name: string;
	/** Full label from the data ("WF 2023 (47th, Luxor), held 2024"). */
	label: string;
	teams: number;
	balloons: Balloon[];
}

export interface BalloonWallData {
	rows: BalloonRow[];
	/** Labels of editions that have problems but no solved counts (ICPC WF 2010, 2011). */
	missing: string[];
	/** Problems that no team solved, over all rows. */
	unsolved: number;
	/** Problems that every team solved, over all rows. */
	allSolved: number;
	problems: number;
}

/** Edition of a problem: same year and a round of that edition (several WF editions share 2024). */
function editionOf(d: ContestFile, p: ContestFile['problems'][number]) {
	return d.editions.find((e) => e.year === p.year && e.rounds.some((r) => r.id === p.round));
}

export function balloonWall(d: ContestFile): BalloonWallData {
	const rows: BalloonRow[] = [];
	const missing: string[] = [];
	for (const e of d.editions) {
		const probs = d.problems
			.filter((p) => editionOf(d, p) === e)
			.sort((a, b) => Number(a.number) - Number(b.number));
		if (!probs.length) continue;
		const balloons: Balloon[] = [];
		for (const p of probs) {
			const solved = p.difficulty?.solved;
			const teams = p.difficulty?.teams;
			if (solved === undefined || !teams) continue;
			balloons.push({ letter: p.letter ?? String(p.number), name: p.name, solved, teams, share: Math.min(1, Math.max(0, solved / teams)) });
		}
		if (!balloons.length) {
			missing.push(e.label.split(' (')[0]);
			continue;
		}
		rows.push({
			key: e.key ?? String(e.year),
			name: e.label.split(' (')[0],
			label: e.label,
			teams: Math.max(...balloons.map((b) => b.teams)),
			balloons,
		});
	}
	const all = rows.flatMap((r) => r.balloons);
	return {
		rows,
		missing,
		unsolved: all.filter((b) => b.solved === 0).length,
		allSolved: all.filter((b) => b.solved === b.teams).length,
		problems: all.length,
	};
}

/**
 * SVG path of the filled part of a circle (center cx, cy, radius r) up to the level `share` of its height,
 * measured from the bottom: a circular segment. Empty string for 0; a full circle for 1.
 */
export function fillPath(cx: number, cy: number, r: number, share: number): string {
	const f = Math.min(1, Math.max(0, share));
	const n = (v: number) => String(Math.round(v * 100) / 100);
	if (f <= 0) return '';
	if (f >= 1) return `M${n(cx - r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 0 ${n(cx + r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 0 ${n(cx - r)} ${n(cy)}Z`;
	const y = cy + r - 2 * r * f;
	const half = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy)));
	// From the left end of the chord to the right end, counterclockwise on screen (through the bottom).
	return `M${n(cx - half)} ${n(y)}A${n(r)} ${n(r)} 0 ${f > 0.5 ? 1 : 0} 0 ${n(cx + half)} ${n(y)}Z`;
}

// ---------- 2. IOI skyline ---------------------------------------------------------------------------------------

export interface SkylineTask {
	name: string;
	/** Task number in the year (1..6, 1..8 in 2010). */
	number: number;
	/** Round id: d1 / d2. */
	day: string;
	avg: number;
	/** 'easy' = highest average of the year, 'hard' = lowest. */
	mark?: 'easy' | 'hard';
}

export interface SkylineYear {
	year: number;
	tasks: SkylineTask[];
	easiest: SkylineTask;
	hardest: SkylineTask;
}

export interface SkylineData {
	years: SkylineYear[];
	/** Years with tasks but no average score. */
	missing: number[];
	easiest: { year: number; task: SkylineTask };
	hardest: { year: number; task: SkylineTask };
	tasks: number;
}

export function ioiSkyline(d: ContestFile): SkylineData {
	const byYear = new Map<number, SkylineTask[]>();
	const missing = new Set<number>();
	for (const p of d.problems) {
		const avg = p.difficulty?.avg;
		if (avg === undefined) {
			missing.add(p.year);
			continue;
		}
		const list = byYear.get(p.year) ?? [];
		list.push({ name: p.name, number: Number(p.number), day: p.round, avg });
		byYear.set(p.year, list);
	}
	const years: SkylineYear[] = [...byYear.entries()]
		.sort((a, b) => a[0] - b[0])
		.map(([year, tasks]) => {
			tasks.sort((a, b) => a.number - b.number);
			const easiest = tasks.reduce((m, t) => (t.avg > m.avg ? t : m));
			const hardest = tasks.reduce((m, t) => (t.avg < m.avg ? t : m));
			easiest.mark = 'easy';
			hardest.mark = 'hard';
			return { year, tasks, easiest, hardest };
		});
	let easiest = { year: years[0].year, task: years[0].easiest };
	let hardest = { year: years[0].year, task: years[0].hardest };
	for (const y of years) {
		if (y.easiest.avg > easiest.task.avg) easiest = { year: y.year, task: y.easiest };
		if (y.hardest.avg < hardest.task.avg) hardest = { year: y.year, task: y.hardest };
	}
	return {
		years,
		missing: [...missing].filter((y) => !byYear.has(y)).sort((a, b) => a - b),
		easiest,
		hardest,
		tasks: years.reduce((s, y) => s + y.tasks.length, 0),
	};
}

// ---------- 3. CSES mosaic ---------------------------------------------------------------------------------------

export type CsesStatus = 'solved' | 'listed' | 'mapped' | 'unclassified';

/** The part of data/cses-index.json the mosaic reads. */
export interface CsesIndex {
	total: number;
	sections: { name: string; total: number }[];
	tasks: { id: number; name: string; section: string; topic: string; status: CsesStatus }[];
}

export interface CsesTile {
	id: number;
	name: string;
	area: string;
	/** The site has a problem note with a solution (status "solved" in the index). */
	note: boolean;
}

export interface CsesSection {
	name: string;
	tiles: CsesTile[];
	notes: number;
	/** Tasks per area, in area order, only areas that occur. */
	areas: { area: string; count: number }[];
}

export interface CsesMosaicData {
	sections: CsesSection[];
	total: number;
	notes: number;
	/** Areas that occur, in area order, with their task counts. */
	areas: { area: string; count: number }[];
}

export function csesMosaic(index: CsesIndex, areaOrder: readonly string[]): CsesMosaicData {
	const rank = (a: string) => {
		const i = areaOrder.indexOf(a);
		return i < 0 ? areaOrder.length : i;
	};
	const countAreas = (tiles: CsesTile[]) => {
		const m = new Map<string, number>();
		for (const t of tiles) m.set(t.area, (m.get(t.area) ?? 0) + 1);
		return [...m.entries()].map(([area, count]) => ({ area, count })).sort((a, b) => rank(a.area) - rank(b.area) || a.area.localeCompare(b.area));
	};
	const sections: CsesSection[] = index.sections.map((s) => {
		const tiles = index.tasks
			.filter((t) => t.section === s.name)
			.map((t) => ({ id: t.id, name: t.name, area: t.topic.split('/')[0], note: t.status === 'solved' }));
		return { name: s.name, tiles, notes: tiles.filter((t) => t.note).length, areas: countAreas(tiles) };
	});
	const all = sections.flatMap((s) => s.tiles);
	return { sections, total: all.length, notes: all.filter((t) => t.note).length, areas: countAreas(all) };
}

/** Tile position inside a section grid of `cols` columns. */
export function tileXY(i: number, cols: number, size: number, gap: number): { x: number; y: number } {
	return { x: (i % cols) * (size + gap), y: Math.floor(i / cols) * (size + gap) };
}

/**
 * Problem Finder item ids → CSES task id, for the reader's progress dots. External items carry the task URL in
 * their id ("x:<slug>|<title>|https://cses.fi/problemset/task/1068"); repo items are "r:<code>" and need the map
 * built from data/problem-catalog.json.
 */
export function csesTaskOfFinderId(id: string, repoCodes: Record<string, number>): number | undefined {
	if (id.startsWith('r:')) return repoCodes[id.slice(2)];
	const m = /cses\.fi\/problemset\/task\/(\d+)/.exec(id);
	return m ? Number(m[1]) : undefined;
}

/** repo code → CSES task id, from the repo catalog rows whose judge URL is a CSES task. */
export function repoCsesCodes(rows: { code: string; judge_url?: string | null }[]): Record<string, number> {
	const out: Record<string, number> = {};
	for (const r of rows) {
		const m = /cses\.fi\/problemset\/task\/(\d+)/.exec(r.judge_url ?? '');
		if (m) out[r.code] = Number(m[1]);
	}
	return out;
}

/** CSES task ids the reader marked solved or reviewed in the Problem Finder log. */
export function solvedCsesTasks(log: Record<string, string>, repoCodes: Record<string, number>): Set<number> {
	const out = new Set<number>();
	for (const [id, s] of Object.entries(log)) {
		if (s !== 'solved' && s !== 'reviewed') continue;
		const t = csesTaskOfFinderId(id, repoCodes);
		if (t !== undefined) out.add(t);
	}
	return out;
}

export const AREA_EN: Record<string, string> = {
	foundations: 'Foundations',
	'data-structures': 'Data structures',
	graphs: 'Graphs',
	dp: 'Dynamic programming',
	greedy: 'Greedy',
	math: 'Math',
	combinatorics: 'Combinatorics',
	strings: 'Strings',
	geometry: 'Geometry',
	advanced: 'Advanced',
};
