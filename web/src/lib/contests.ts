/**
 * Official contest archives (data/contests/<series>.json, built by scripts/contests/build_*.py) plus the USACO
 * archive (data/usaco-index.json), in one shape for the Contests pages and for the "From official contests" block
 * on topic pages. Topics on a problem always carry their source; see the rules on contests/ (the hub page).
 */
import usaco from '../../../data/usaco-index.json';
import topicResources from '../../../data/topic-resources.json';

export type Lang = 'en' | 'vi';

/** Where a topic mapping comes from. Codeforces / Luogu / DMOJ tags are never a source. */
/** archive-editorial: an editorial in the official archive that does not say it is the organizers' own solution. */
export type TopicSource = 'editorial' | 'archive-editorial' | 'guide' | 'repo' | 'vnoi-wiki' | 'vnoi-tags' | 'vnoj-editorial';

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
	/** English gloss of a title in another language, written for this site (not an official title). */
	gloss?: string;
	/** Why the task has no topic yet (for example "editorial not yet read"). */
	no_topic?: string;
	/** `vnoj`: the same task on VNOJ when `judge` is another site (ICPC Vietnam 2017-2020 on Kattis). */
	links: { judge?: string; statement?: string; solution?: string; stats?: string; vnoj?: string };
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
	/** Part of the series page this edition is listed in (ICPC Vietnam: regional, national, provincial). */
	section?: string;
	/** Short name of this edition's contest when it differs from the series' (JOI camp: "JOI SC"). */
	short?: string;
	links?: { official?: string; solutions?: string; tests?: string; problemset?: string; standings?: string; scoreboard?: string; sketches?: string };
	rounds: ContestRound[];
}

export interface ContestData {
	series: string;
	name: string;
	short: string;
	/** Language of the task names (default 'en'); VOI names are Vietnamese. */
	lang?: Lang;
	retrieved: string;
	note: string;
	sources: Record<string, string>;
	/** ioi-average: {avg, max, full}; teams-solved: {solved, teams}; vnoj-points: {points} (VNOJ practice points, higher = harder; hidden on narrow screens); contest-points: {points} (the task's points in the contest, set by the organizer; hidden on narrow screens); none: no column. */
	difficulty: 'ioi-average' | 'teams-solved' | 'vnoj-points' | 'contest-points' | 'none';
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
		key: 'voi',
		page: 'contests/voi',
		short: 'VOI',
		name: { en: 'Vietnam Olympiad in Informatics', vi: 'Kỳ thi chọn học sinh giỏi quốc gia môn Tin học' },
		who: { en: 'Vietnamese upper-secondary students, two days of three tasks; the first step towards the IOI team.', vi: 'Học sinh THPT Việt Nam, hai ngày thi, mỗi ngày ba bài; bước đầu tiên để vào đội tuyển IOI.' },
		data: bySeries.get('voi'),
	},
	{
		key: 'voi-tst',
		page: 'contests/voi-tst',
		short: 'VOI TST',
		name: { en: 'Vietnam Olympiad Team Selection Test', vi: 'Kỳ thi chọn đội tuyển Olympic' },
		who: {
			en: 'The best VOI contestants, two days of three tasks (four in 2018); it selects the IOI team.',
			vi: 'Các thí sinh VOI xuất sắc nhất, hai ngày thi, mỗi ngày ba bài (năm 2018 bốn bài); kỳ thi chọn đội tuyển IOI.',
		},
		data: bySeries.get('voi-tst'),
	},
	{
		key: 'vnoi-cup',
		page: 'contests/vnoi-cup',
		short: 'VNOI Cup',
		name: { en: 'VNOI Cup', vi: 'VNOI Cup' },
		who: {
			en: 'Open to everyone, online qualification rounds on VNOJ, then an onsite five-hour Final for the top contestants.',
			vi: 'Ai cũng tham gia được: các vòng loại trực tuyến trên VNOJ, rồi vòng Chung kết năm giờ tại chỗ cho các thí sinh dẫn đầu.',
		},
		data: bySeries.get('vnoi-cup'),
	},
	{
		key: 'joi',
		page: 'contests/joi',
		short: 'JOI',
		name: { en: 'Japanese Olympiad in Informatics (Final Round and Spring Camp)', vi: 'Olympic Tin học Nhật Bản (vòng chung kết và trại xuân)' },
		who: {
			en: 'Japanese secondary-school students: a five-task Final Round, then a four-day Spring Camp that selects the IOI team.',
			vi: 'Học sinh phổ thông Nhật Bản: vòng chung kết năm bài, rồi trại xuân bốn ngày thi để chọn đội tuyển IOI.',
		},
		data: bySeries.get('joi'),
	},
	{
		key: 'boi',
		page: 'contests/boi',
		short: 'BOI',
		name: { en: 'Baltic Olympiad in Informatics', vi: 'Olympic Tin học vùng Baltic' },
		who: {
			en: 'Secondary-school students from ten Baltic Sea countries (and guests), two days of three tasks; IOI-eligible contestants only.',
			vi: 'Học sinh phổ thông mười nước quanh biển Baltic (và nước khách mời), hai ngày thi, mỗi ngày ba bài; thí sinh phải đủ điều kiện dự IOI.',
		},
		data: bySeries.get('boi'),
	},
	{
		key: 'ceoi',
		page: 'contests/ceoi',
		short: 'CEOI',
		name: { en: 'Central European Olympiad in Informatics', vi: 'Olympic Tin học Trung Âu' },
		who: {
			en: 'Secondary-school students from Central European countries, up to four per country: two five-hour days of three IOI-style tasks.',
			vi: 'Học sinh phổ thông các nước Trung Âu, mỗi nước tối đa bốn em: hai ngày thi năm giờ, mỗi ngày ba bài kiểu IOI.',
		},
		data: bySeries.get('ceoi'),
	},
	{
		key: 'egoi',
		page: 'contests/egoi',
		short: 'EGOI',
		name: { en: "European Girls' Olympiad in Informatics", vi: 'Olympic Tin học Nữ sinh châu Âu' },
		who: {
			en: 'Young women up to 20 at secondary school, four per country from Europe and invited countries; two days of four tasks.',
			vi: 'Nữ sinh phổ thông không quá 20 tuổi, mỗi nước bốn thí sinh, từ châu Âu và các nước được mời; hai ngày thi, mỗi ngày bốn bài.',
		},
		data: bySeries.get('egoi'),
	},
	{
		key: 'ejoi',
		page: 'contests/ejoi',
		short: 'EJOI',
		name: { en: 'European Junior Olympiad in Informatics', vi: 'Olympic Tin học Trẻ châu Âu' },
		who: {
			en: 'School students who turn at most 15 in the contest year, up to four per country in Europe; two days of three tasks.',
			vi: 'Học sinh phổ thông đủ tối đa 15 tuổi trong năm thi, mỗi nước tối đa bốn thí sinh, các nước châu Âu; hai ngày thi, mỗi ngày ba bài.',
		},
		data: bySeries.get('ejoi'),
	},
	{
		key: 'icpc-vn',
		page: 'contests/icpc-vietnam',
		short: 'ICPC VN',
		name: { en: 'ICPC Vietnam (National and Regional)', vi: 'ICPC Việt Nam (vòng Quốc gia và Regional)' },
		who: {
			en: 'University teams of three: provincial rounds, the national round, then the ICPC Asia Regional held in Vietnam.',
			vi: 'Đội ba sinh viên: vòng miền, vòng Quốc gia, rồi kỳ ICPC Asia Regional tổ chức tại Việt Nam.',
		},
		data: bySeries.get('icpc-vn'),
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
	/** Task id inside its archive (USACO: the cpid). */
	id: string;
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
		// A USACO problem set in two divisions counts once; an archive task counts once per id, as in the Problem Finder.
		const same = (r: ContestRef) => r.series === ref.series && (r.id === ref.id || (ref.series === 'usaco' && r.name === ref.name && r.year === ref.year));
		if (!list.some(same)) list.push(ref);
		map.set(slug, list);
	};
	for (const s of SERIES) {
		const d = s.data;
		if (!d) continue;
		for (const p of d.problems) {
			// The edition that holds this round (several ICPC WF editions share 2024), named by its season.
			const ed = d.editions.find((e) => e.year === p.year && e.rounds.some((r) => r.id === p.round));
			// Several rounds in one edition (IOI days), or one round per edition split into sections (ICPC VN).
			const round = ed && (ed.rounds.length > 1 || ed.section) ? ` ${ed.rounds.find((r) => r.id === p.round)!.label}` : '';
			const label = `${ed?.short ?? s.short} ${ed?.season ?? p.year}${round}`;
			for (const t of p.topics)
				add(t.slug, { id: p.id, series: s.key, short: s.short, page: s.page, year: p.year, label, name: p.name, url: p.links.judge ?? p.links.statement, source: t.source });
		}
	}
	type UsacoProblem = { cpid: number; name: string; division: string; year: number; contest: string; topics: string[] };
	const DIV: Record<string, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum' };
	for (const p of (usaco as { contests: { problems: UsacoProblem[] } }).contests.problems)
		for (const slug of p.topics)
			add(slug, {
				id: String(p.cpid),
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

/** The "From official contests" block of a topic page: its anchor and its title. */
export const CONTEST_BLOCK = {
	id: 'contest-links-title',
	title: { en: 'From Official Contests', vi: 'Bài từ các kỳ thi chính thức' },
};

/** The topic slug (data/topic-resources.json) of a topic page id, EN or VI. */
export function topicSlugOfPage(id: string): string | undefined {
	const route = id.replace(/^vi\//, '').replace(/\/$/, '');
	if (!route.startsWith('topics/')) return undefined;
	return Object.entries(topicResources as Record<string, { topic_path: string }>).find(([, r]) => r.topic_path === route)?.[0];
}

/** Contest problems of a topic page (EN or VI id), newest first; [] for any other page. */
export function contestRefsOfPage(id: string): ContestRef[] {
	const slug = topicSlugOfPage(id);
	return (slug && contestRefsByTopic().get(slug)) || [];
}

/** Problems of a series with at least one topic. */
export const mappedCount = (d: ContestData) => d.problems.filter((p) => p.topics.length > 0).length;
