/**
 * Ladder progress belts: which martial-arts belt the reader has earned on one practice ladder, from the statuses
 * the Problem Finder and the ProblemList "Done" boxes keep in localStorage (finder/progress.ts: LOG_KEY "cp-finder-log-v1", `{ [itemId]: status }`).
 * Pure logic, tested in belt.test.ts; ProgressBelt.svelte draws it.
 *
 * Solved = "solved" or "reviewed". Two ways to earn a belt:
 * - fraction (default): white at the first solve, then yellow 20%, green 40%, blue 60%, brown 80%, black 100%;
 * - tiers: white at the first solve, yellow = half the Easy tier, green = all Easy, blue = half Medium,
 *   brown = all Medium, black = everything (Hard included). An empty tier counts as done.
 * Stripes (0..3) show progress toward the next belt, like the tape on a real belt.
 */
export type Lang = 'en' | 'vi';
export type Status = 'todo' | 'attempted' | 'solved' | 'reviewed';
export type Tier = 'easy' | 'medium' | 'hard';
export type BeltId = 'none' | 'white' | 'yellow' | 'green' | 'blue' | 'brown' | 'black';
export type BeltMode = 'fraction' | 'tiers';

export const BELTS: BeltId[] = ['none', 'white', 'yellow', 'green', 'blue', 'brown', 'black'];
export const TIERS: Tier[] = ['easy', 'medium', 'hard'];

/** One ladder problem, as the Astro wrapper passes it: the Finder item id, its tier, and the other ids the same
 * problem may be marked under (other topics' catalog rows, the `u:` id of a ProblemList "Done" box). */
export interface LadderItem {
	id: string;
	tier: Tier;
	alt?: string[];
}

/** The reader's status of one ladder problem: solved if any of its ids is solved, else attempted if any is. */
export function itemStatus(item: LadderItem, log: Record<string, Status>): Status | undefined {
	const ids = [item.id, ...(item.alt ?? [])];
	if (ids.some((id) => isSolved(log[id]))) return 'solved';
	if (ids.some((id) => log[id] === 'attempted')) return 'attempted';
	return ids.map((id) => log[id]).find((st) => st !== undefined);
}

/** Finder difficulty (normalizeDifficulty output) → ladder tier. */
export function tierOf(difficulty: string): Tier {
	if (difficulty === 'easy' || difficulty === 'easy-medium') return 'easy';
	if (difficulty === 'hard' || difficulty === 'very-hard') return 'hard';
	return 'medium';
}

export const isSolved = (s: Status | undefined) => s === 'solved' || s === 'reviewed';

export interface TierCount {
	tier: Tier;
	total: number;
	solved: number;
}

export interface BeltResult {
	belt: BeltId;
	/** Next belt to earn (undefined at black). */
	next?: BeltId;
	/** 0..3 stripes toward the next belt. */
	stripes: number;
	total: number;
	solved: number;
	attempted: number;
	tiers: TierCount[];
	/** Fraction of the ladder solved, 0..1. */
	fraction: number;
}

const FRACTION_STEPS: [BeltId, number][] = [
	['yellow', 0.2],
	['green', 0.4],
	['blue', 0.6],
	['brown', 0.8],
	['black', 1],
];

export function computeBelt(items: LadderItem[], log: Record<string, Status>, mode: BeltMode = 'fraction'): BeltResult {
	const tiers: TierCount[] = TIERS.map((tier) => {
		const inTier = items.filter((i) => i.tier === tier);
		return { tier, total: inTier.length, solved: inTier.filter((i) => isSolved(itemStatus(i, log))).length };
	});
	const total = items.length;
	const solved = tiers.reduce((s, t) => s + t.solved, 0);
	const attempted = items.filter((i) => itemStatus(i, log) === 'attempted').length;
	const fraction = total ? solved / total : 0;

	// progress value p in [0, steps]: each belt after white is one unit
	let belt: BeltId = 'none';
	let progress = 0; // 0..1 toward the next belt
	if (solved > 0) {
		if (mode === 'fraction') {
			belt = 'white';
			let lo = 0;
			for (const [b, th] of FRACTION_STEPS) {
				if (fraction >= th - 1e-9) {
					belt = b;
					lo = th;
				} else {
					progress = (fraction - lo) / (th - lo);
					break;
				}
			}
		} else {
			const [e, m] = tiers;
			const half = (t: TierCount) => t.total === 0 || t.solved * 2 >= t.total;
			const all = (t: TierCount) => t.solved >= t.total;
			const ladder: [BeltId, boolean, number][] = [
				['yellow', half(e), e.total ? e.solved / Math.max(1, Math.ceil(e.total / 2)) : 1],
				['green', all(e), e.total ? e.solved / e.total : 1],
				['blue', all(e) && half(m), m.total ? m.solved / Math.max(1, Math.ceil(m.total / 2)) : 1],
				['brown', all(e) && all(m), m.total ? m.solved / m.total : 1],
				['black', solved === total, fraction],
			];
			belt = 'white';
			for (const [b, ok, p] of ladder) {
				if (ok) belt = b;
				else {
					progress = Math.min(0.999, Math.max(0, p));
					break;
				}
			}
		}
	}
	const idx = BELTS.indexOf(belt);
	const next = idx < BELTS.length - 1 ? BELTS[idx + 1] : undefined;
	const stripes = next && belt !== 'none' ? Math.min(3, Math.floor(progress * 4 + 1e-9)) : 0;
	return { belt, next, stripes, total, solved, attempted, tiers, fraction };
}

/** Belt colors: fill, edge, and the stripe/tip color. White and black get an outline so both themes read them. */
export const BELT_COLOR: Record<BeltId, { fill: string; edge: string }> = {
	none: { fill: 'transparent', edge: 'var(--sl-color-gray-4)' },
	white: { fill: '#f3f0e6', edge: '#b9b3a2' },
	yellow: { fill: '#f2c230', edge: '#b88d0c' },
	green: { fill: '#3fa35b', edge: '#277a3f' },
	blue: { fill: '#2f6fd0', edge: '#1f4f9c' },
	brown: { fill: '#8a5a35', edge: '#5e3b20' },
	black: { fill: '#1b1c20', edge: '#6b6f7a' },
};

export const BELT_NAME: Record<Lang, Record<BeltId, string>> = {
	en: { none: 'No belt yet', white: 'White belt', yellow: 'Yellow belt', green: 'Green belt', blue: 'Blue belt', brown: 'Brown belt', black: 'Black belt' },
	vi: { none: 'Chưa có đai', white: 'Đai trắng', yellow: 'Đai vàng', green: 'Đai xanh lá', blue: 'Đai xanh dương', brown: 'Đai nâu', black: 'Đai đen' },
};

/** One encouraging line per belt, written separately in each language. */
export const BELT_LINE: Record<Lang, Record<BeltId, string>> = {
	en: {
		none: 'No problem marked solved yet. Solve the first Easy one and tie on your white belt.',
		white: 'You are on the mat. The first solve is always the hardest: keep going!',
		yellow: 'The basics are starting to stick. Keep the streak of small wins going.',
		green: 'You solve these on purpose now, not by luck.',
		blue: 'Most of the ladder is behind you. Ready to try a Hard one?',
		brown: 'Only the toughest few are left. Take them one at a time.',
		black: 'Every problem on this ladder solved. Now explain one to a friend.',
	},
	vi: {
		none: 'Chưa có bài nào được đánh dấu là đã giải. Giải bài Dễ đầu tiên để thắt đai trắng nhé.',
		white: 'Bạn đã bước lên thảm. Bài đầu tiên luôn khó nhất: cứ tiếp tục nhé!',
		yellow: 'Kiến thức cơ bản đã bắt đầu thấm. Cứ giữ chuỗi những chiến thắng nhỏ.',
		green: 'Giờ bạn giải có chủ đích, không còn nhờ may nữa.',
		blue: 'Bạn đã đi qua phần lớn chặng đường. Sẵn sàng thử một bài Khó chưa?',
		brown: 'Chỉ còn vài bài khó nhất. Cứ từng bài một.',
		black: 'Bạn đã giải hết thang này. Giờ thử giảng lại một bài cho bạn bè xem.',
	},
};

/** Finder route of one topic slug ("graphs/lca" → area graphs, topic graphs/lca). */
export function finderQuery(slug: string): string {
	const area = slug.split('/')[0];
	return `?area=${encodeURIComponent(area)}&topic=${encodeURIComponent(slug)}`;
}

/** Topic page id ("topics/foundations/patterns/prefix-sums") or ladder page id → the Finder topic slug. */
export function slugFromPageId(id: string): string | undefined {
	const clean = id.replace(/^vi\//, '').replace(/\/$/, '').replace(/\.mdx?$/, '');
	let m = /^topics\/(.+)$/.exec(clean);
	// Group folders inside an area (foundations/patterns, foundations/thinking) are not part of the Finder slug.
	if (m && m[1].includes('/')) return m[1].replace(/\/(?:patterns|thinking)\//, '/');
	m = /^practice\/ladders\/([^/]+\/[^/]+)$/.exec(clean);
	if (m) return m[1];
	return undefined;
}
