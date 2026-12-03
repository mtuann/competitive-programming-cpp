/**
 * Official contest archives (data/contests/<series>.json, built by scripts/contests/build_*.py) plus the USACO
 * archive (data/usaco-index.json), in one shape for the Contests pages and for the "From official contests" block
 * on topic pages. Topics on a problem always carry their source; see the rules on contests/ (the hub page).
 */
import usaco from '../../../data/usaco-index.json';

export type Lang = 'en' | 'vi';

/** Where a topic mapping comes from. Codeforces / Luogu / DMOJ tags are never a source. */
export type TopicSource = 'editorial' | 'guide' | 'repo' | 'vnoi-wiki' | 'vnoi-tags';

export interface ContestTopic {
	slug: string;
	source: TopicSource;
	/** URL (with section) of the editorial, wiki article path, or tag name. */
	ref?: string;
	/** A few words of the source that name the technique. */
	quote?: string;
	checked?: 'agent' | 'teacher';
	date?: string;
}

export interface ContestProblem {
	id: string;
	year: number;
	round: string;
	number: number | string;
	/** ICPC-style problem letter, shown instead of the number. */
	letter?: string;
	name: string;
	links: { judge?: string; statement?: string; solution?: string; stats?: string };
	mirrors?: { judge: string; code?: string; url?: string }[];
	difficulty?: Record<string, number>;
	topics: ContestTopic[];
}

export interface ContestRound {
	id: string;
	label: string;
	links?: { judge?: string; virtual?: string };
}

export interface ContestEdition {
	year: number;
	/** Set when several editions share a year (ICPC WF 2024: 2024a, 2024b, 2024c). */
	key?: string;
	/** The year in the contest's own name, when it differs from the year it was held. */
	season?: number;
	label: string;
	links?: { official?: string; solutions?: string; tests?: string; problemset?: string; standings?: string; scoreboard?: string; sketches?: string };
	rounds: ContestRound[];
}

export interface ContestData {
	series: string;
	name: string;
	short: string;
	retrieved: string;
	note: string;
	sources: Record<string, string>;
	/** ioi-average: {avg, max, full}; teams-solved: {solved, teams}; none: no column. */
	difficulty: 'ioi-average' | 'teams-solved' | 'none';
	first: number;
	last: number;
	editions: ContestEdition[];
	problems: ContestProblem[];
}

/** Series shown on the Contests pages, in hub order. `page` is the route under contests/. */
export interface SeriesInfo {
	key: string;
	page: string;
	short: string;
	name: { en: string; vi: string };
	who: { en: string; vi: string };
	data?: ContestData;
}

const files = import.meta.glob<ContestData>('../../../data/contests/*.json', { eager: true, import: 'default' });
const bySeries = new Map(Object.values(files).map((d) => [d.series, d]));

export const SERIES: SeriesInfo[] = [
	{
		key: 'ioi',
		page: 'contests/ioi',
		short: 'IOI',
		name: { en: 'International Olympiad in Informatics', vi: 'Olympic Tin học Quốc tế' },
		who: { en: 'Secondary-school students, four per country; Vietnam takes part every year.', vi: 'Học sinh THPT, mỗi nước tối đa bốn thí sinh; Việt Nam dự thi hằng năm.' },
		data: bySeries.get('ioi'),
	},
	{
		key: 'apio',
		page: 'contests/apio',
		short: 'APIO',
		name: { en: 'Asia-Pacific Informatics Olympiad', vi: 'Olympic Tin học châu Á - Thái Bình Dương' },
		who: { en: 'Secondary-school students, online at sites in each country; a step towards IOI.', vi: 'Học sinh THPT, thi trực tuyến tại điểm thi của từng nước; một bước chuẩn bị cho IOI.' },
		data: bySeries.get('apio'),
	},
	{
		key: 'apc',
		page: 'contests/icpc-apc',
		short: 'ICPC APC',
		name: { en: 'ICPC Asia Pacific Championship', vi: 'ICPC Asia Pacific Championship' },
		who: { en: 'University teams of three that advanced from the Asia Pacific regionals; a path to the World Finals.', vi: 'Đội ba sinh viên vượt qua các vòng Regional châu Á - Thái Bình Dương; một đường tới World Finals.' },
		data: bySeries.get('apc'),
	},
	{
		key: 'icpc-wf',
		page: 'contests/icpc-world-finals',
		short: 'ICPC WF',
		name: { en: 'ICPC World Finals', vi: 'ICPC World Finals' },
		who: { en: 'The world championship of university teams of three, who qualify through regional contests.', vi: 'Giải vô địch thế giới của các đội ba sinh viên, vào chung kết qua các kỳ Regional.' },
		data: bySeries.get('icpc-wf'),
	},
];

export const USACO_SERIES = {
	key: 'usaco',
	page: 'practice/usaco',
	short: 'USACO',
	name: { en: 'USA Computing Olympiad', vi: 'Olympic Tin học Hoa Kỳ' },
};

/** One row of the "From official contests" block on a topic page. */
export interface ContestRef {
	series: string;
	short: string;
	page: string;
	year: number;
	label: string;
	name: string;
	url?: string;
	source: TopicSource;
}

/** topic slug -> contest problems mapped to it (official archives and USACO), newest first. Built once. */
let reverse: Map<string, ContestRef[]> | undefined;
export function contestRefsByTopic(): Map<string, ContestRef[]> {
	if (reverse) return reverse;
	const map = new Map<string, ContestRef[]>();
	const add = (slug: string, ref: ContestRef) => {
		const list = map.get(slug) ?? [];
		if (!list.some((r) => r.series === ref.series && r.name === ref.name && r.year === ref.year)) list.push(ref);
		map.set(slug, list);
	};
	for (const s of SERIES) {
		const d = s.data;
		if (!d) continue;
		for (const p of d.problems) {
			// The edition that holds this round (several ICPC WF editions share 2024), named by its season.
			const ed = d.editions.find((e) => e.year === p.year && e.rounds.some((r) => r.id === p.round));
			const round = ed && ed.rounds.length > 1 ? ` ${ed.rounds.find((r) => r.id === p.round)!.label}` : '';
			const label = `${s.short} ${ed?.season ?? p.year}${round}`;
			for (const t of p.topics)
				add(t.slug, { series: s.key, short: s.short, page: s.page, year: p.year, label, name: p.name, url: p.links.judge ?? p.links.statement, source: t.source });
		}
	}
	type UsacoProblem = { cpid: number; name: string; division: string; year: number; contest: string; topics: string[] };
	const DIV: Record<string, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum' };
	for (const p of (usaco as { contests: { problems: UsacoProblem[] } }).contests.problems)
		for (const slug of p.topics)
			add(slug, {
				series: 'usaco',
				short: 'USACO',
				page: USACO_SERIES.page,
				year: p.year,
				label: `USACO ${p.year} ${DIV[p.division] ?? p.division}`,
				name: p.name,
				url: `https://usaco.org/index.php?page=viewproblem2&cpid=${p.cpid}`,
				source: 'guide',
			});
	for (const list of map.values()) list.sort((a, b) => b.year - a.year || a.series.localeCompare(b.series));
	reverse = map;
	return map;
}

/** Problems of a series with at least one topic. */
export const mappedCount = (d: ContestData) => d.problems.filter((p) => p.topics.length > 0).length;
