/**
 * Gale-Shapley (deferred acceptance) on the pairing engine, running the lines of
 * templates/graphs/gale-shapley-stable-marriage.cpp: proposers 1..n on the left, accepters 1′..n′ on the right,
 * lists best first, rank[a][p] = position of p in a's list. Edges drawn are the proposals made so far.
 */
import template from '../../../../../templates/graphs/gale-shapley-stable-marriage.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Mark } from '../kit/marks';
import { PairCanvas, type LText, type PairEdge, type PairingDef, type PairStep, type Panel, type ParseResult } from '../engines/pairing/types';

export const code = extractBlock(template, 'long long solve()');
export const gsLines = lineTable(code, {
	start: 'int p = s;',
	propose: 'int a = pref[p][next[p]++];',
	test: 'if (q == 0 || rank[a][p] < rank[a][q])',
	hold: 'match_a[a] = p;',
	next: 'p = q;',
	reject: '// otherwise a rejects p',
	done: 'return proposals;',
});
const L = gsLines;

export interface PrefInput {
	n: number;
	/** prop[p - 1] = accepters, best first (1-based ids) */
	prop: number[][];
	/** acc[a - 1] = proposers, best first */
	acc: number[][];
}

export const PREF_MAX = 6;
const err = (en: string, vi: string): { ok: false; error: LText } => ({ ok: false, error: { en, vi } });

function parseSide(text: string, n: number, who: { en: string; vi: string }): ParseResult<number[][]> {
	const rows = text.split('/').map((r) => r.trim().split(/\s+/).filter(Boolean));
	if (rows.length !== n) return err(`${who.en}: expected ${n} lists separated by "/".`, `${who.vi}: cần ${n} danh sách, cách nhau bởi "/".`);
	const out: number[][] = [];
	for (let i = 0; i < n; i += 1) {
		const nums = rows[i].map(Number);
		const ok = nums.length === n && nums.every((x) => Number.isInteger(x) && x >= 1 && x <= n) && new Set(nums).size === n;
		if (!ok) return err(`${who.en}: list ${i + 1} must be a permutation of 1..${n}.`, `${who.vi}: danh sách ${i + 1} phải là một hoán vị của 1..${n}.`);
		out.push(nums);
	}
	return { ok: true, input: out };
}

export function parsePref(text: string): ParseResult<PrefInput> {
	const m = text.trim().match(/^(\d+)\s*:(.*);(.*)$/s);
	if (!m) return err('Write "n: proposer lists / ... ; accepter lists / ...".', 'Viết "n: danh sách bên cầu hôn / ... ; danh sách bên nhận / ...".');
	const n = Number(m[1]);
	if (n < 1 || n > PREF_MAX) return err(`n is 1..${PREF_MAX}.`, `n nằm trong 1..${PREF_MAX}.`);
	const p = parseSide(m[2], n, { en: 'Proposers', vi: 'Bên cầu hôn' });
	if (!p.ok) return p;
	const a = parseSide(m[3], n, { en: 'Accepters', vi: 'Bên nhận' });
	if (!a.ok) return a;
	return { ok: true, input: { n, prop: p.input, acc: a.input } };
}

export function formatPref(x: PrefInput): string {
	const side = (l: number[][]) => l.map((r) => r.join(' ')).join(' / ');
	return `${x.n}: ${side(x.prop)} ; ${side(x.acc)}`;
}

export function randomPref(rand: () => number): PrefInput {
	const n = 3 + Math.floor(rand() * 3);
	const perm = () => {
		const a = Array.from({ length: n }, (_, i) => i + 1);
		for (let i = n - 1; i > 0; i -= 1) {
			const j = Math.floor(rand() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		return a;
	};
	return { n, prop: Array.from({ length: n }, perm), acc: Array.from({ length: n }, perm) };
}

export const messages = {
	en: {
		start: '{p} is free and starts proposing.',
		propose: '{p} proposes to {a}′, choice number {k} on her list.',
		take: '{a}′ was free: {a}′ holds {p}.',
		swap: '{a}′ prefers {p} (rank {rp}) to {q} (rank {rq}): holds {p}, and {q} is free again and proposes next.',
		reject: '{a}′ prefers {q} (rank {rq}) to {p} (rank {rp}): rejects {p}, who proposes again.',
		done: 'Everyone is matched after {k} proposals, and no pair blocks: the matching is stable.',
	},
	vi: {
		start: '{p} đang tự do và bắt đầu cầu hôn.',
		propose: '{p} cầu hôn {a}′, lựa chọn thứ {k} trong danh sách của mình.',
		take: '{a}′ đang trống: {a}′ giữ {p}.',
		swap: '{a}′ thích {p} (hạng {rp}) hơn {q} (hạng {rq}): giữ {p}, còn {q} tự do trở lại và cầu hôn tiếp.',
		reject: '{a}′ thích {q} (hạng {rq}) hơn {p} (hạng {rp}): từ chối {p}, và {p} cầu hôn tiếp.',
		done: 'Mọi người đã được ghép sau {k} lời cầu hôn, và không có cặp chặn nào: cặp ghép ổn định.',
	},
};

export interface GsResult {
	/** index 0 unused */
	match_p: number[];
	match_a: number[];
	proposals: number;
	/** every proposal as "p→a′ take|swap q|reject" */
	events: string[];
}

/** Blocking pairs (p, a) of a matching mp (mp[p] = accepter), for figures and tests. */
export function blockingPairs(x: PrefInput, mp: number[]): [number, number][] {
	const n = x.n;
	const rp = x.prop.map((l) => Object.fromEntries(l.map((a, k) => [a, k])) as Record<number, number>);
	const ra = x.acc.map((l) => Object.fromEntries(l.map((p, k) => [p, k])) as Record<number, number>);
	const ma = Array(n + 1).fill(0);
	for (let p = 1; p <= n; p += 1) ma[mp[p]] = p;
	const out: [number, number][] = [];
	for (let p = 1; p <= n; p += 1)
		for (let a = 1; a <= n; a += 1) if (rp[p - 1][a] < rp[p - 1][mp[p]] && ra[a - 1][p] < ra[a - 1][ma[a]]) out.push([p, a]);
	return out;
}

export function* galeShapleySteps(x: PrefInput): Generator<PairStep> {
	const { n } = x;
	const rank = x.acc.map((l) => {
		const r = Array(n + 1).fill(0);
		l.forEach((p, k) => (r[p] = k));
		return r;
	});
	const next = Array(n + 1).fill(0);
	const mp = Array(n + 1).fill(0);
	const ma = Array(n + 1).fill(0);
	const tried: { p: number; a: number }[] = [];
	const events: string[] = [];
	let proposals = 0;
	const c = new PairCanvas(n, n);
	const subs = () => {
		for (let p = 1; p <= n; p += 1) c.subL(p, mp[p] ? `→${mp[p]}′` : '');
		for (let a = 1; a <= n; a += 1) c.subR(a, ma[a] ? `←${ma[a]}` : '');
	};
	const edges = (cur?: { p: number; a: number; mark: Mark }): PairEdge[] => {
		const out: PairEdge[] = [];
		for (const t of tried) {
			if (cur && t.p === cur.p && t.a === cur.a) continue;
			if (mp[t.p] === t.a) out.push({ u: t.p, v: t.a, mark: 'done' });
			else out.push({ u: t.p, v: t.a, mark: 'muted', dashed: true });
		}
		if (cur) out.push({ u: cur.p, v: cur.a, mark: cur.mark });
		return out;
	};
	const panels = (cur?: { p: number; a: number }): Panel[] => {
		const pm: Record<string, Mark | undefined> = {};
		for (let p = 1; p <= n; p += 1)
			for (let k = 0; k < next[p]; k += 1) {
				const a = x.prop[p - 1][k];
				pm[`${p - 1},${k}`] = mp[p] === a ? 'done' : 'muted';
			}
		const am: Record<string, Mark | undefined> = {};
		for (let a = 1; a <= n; a += 1) if (ma[a]) am[`${a - 1},${rank[a - 1][ma[a]]}`] = 'done';
		if (cur) {
			pm[`${cur.p - 1},${next[cur.p] - 1}`] = 'active';
			am[`${cur.a - 1},${rank[cur.a - 1][cur.p]}`] = 'active';
		}
		return [
			{ kind: 'table', title: { en: 'proposers: lists, best first', vi: 'bên cầu hôn: danh sách, tốt nhất trước' }, rows: x.prop.map((l) => l.map((a) => `${a}′`)), rowHeaders: Array.from({ length: n }, (_, i) => i + 1), colHeaders: Array.from({ length: n }, (_, k) => `#${k + 1}`), marks: pm },
			{ kind: 'table', title: { en: 'accepters: lists, best first', vi: 'bên nhận: danh sách, tốt nhất trước' }, rows: x.acc.map((l) => l.map(String)), rowHeaders: Array.from({ length: n }, (_, i) => `${i + 1}′`), colHeaders: Array.from({ length: n }, (_, k) => `#${k + 1}`), marks: am },
		];
	};

	for (let s = 1; s <= n; s += 1) {
		let p = s;
		subs();
		yield c.step('start', { line: L.start, vars: { s, p }, args: { p }, edges: edges(), leftMarks: { [p]: 'active' }, panels: panels() });
		while (p !== 0) {
			const a = x.prop[p - 1][next[p]];
			next[p] += 1;
			proposals += 1;
			tried.push({ p, a });
			const q = ma[a];
			yield c.step('propose', { line: L.propose, vars: { p, a, q, proposals }, args: { p, a, k: next[p] }, edges: edges({ p, a, mark: 'active' }), leftMarks: { [p]: 'active' }, rightMarks: { [a]: 'active' }, panels: panels({ p, a }) });
			if (q === 0 || rank[a - 1][p] < rank[a - 1][q]) {
				ma[a] = p;
				mp[p] = a;
				if (q) mp[q] = 0;
				subs();
				if (q === 0) {
					events.push(`${p}→${a}′ take`);
					yield c.step('take', { line: L.hold, vars: { p, a, q }, args: { p, a }, edges: edges(), rightMarks: { [a]: 'done' }, panels: panels() });
				} else {
					events.push(`${p}→${a}′ swap ${q}`);
					yield c.step('swap', { line: L.next, vars: { p: q, a, q }, args: { p, a, q, rp: rank[a - 1][p] + 1, rq: rank[a - 1][q] + 1 }, edges: edges(), leftMarks: { [q]: 'bad' }, rightMarks: { [a]: 'done' }, panels: panels() });
				}
				p = q;
			} else {
				events.push(`${p}→${a}′ reject`);
				yield c.step('reject', { line: L.reject, vars: { p, a, q }, args: { p, a, q, rp: rank[a - 1][p] + 1, rq: rank[a - 1][q] + 1 }, edges: edges({ p, a, mark: 'bad' }), leftMarks: { [p]: 'bad' }, panels: panels() });
			}
		}
	}
	for (let p = 1; p <= n; p += 1) c.markL(p, 'done');
	for (let a = 1; a <= n; a += 1) c.markR(a, 'done');
	subs();
	const result: GsResult = { match_p: [...mp], match_a: [...ma], proposals, events };
	yield c.step('done', { line: L.done, vars: { proposals }, args: { k: proposals }, edges: edges(), panels: panels(), result: result as unknown as Record<string, unknown> });
}

/** The page's example: the UVa 1175 sample; girls (lists first) propose. */
export const EXAMPLE: PrefInput = {
	n: 5,
	prop: [
		[1, 2, 3, 5, 4],
		[5, 2, 4, 3, 1],
		[3, 5, 1, 2, 4],
		[3, 4, 2, 1, 5],
		[4, 5, 1, 2, 3],
	],
	acc: [
		[2, 5, 4, 1, 3],
		[3, 2, 4, 1, 5],
		[1, 2, 4, 3, 5],
		[4, 1, 2, 5, 3],
		[5, 3, 2, 4, 1],
	],
};

export const legend: { mark: Mark; label: LText }[] = [
	{ mark: 'active', label: { en: 'current proposal', vi: 'lời cầu hôn đang xét' } },
	{ mark: 'done', label: { en: 'held pair (engaged)', vi: 'cặp đang giữ (đính hôn)' } },
	{ mark: 'bad', label: { en: 'rejected or dumped', vi: 'bị từ chối hoặc bị bỏ' } },
	{ mark: 'muted', label: { en: 'earlier proposal, no longer held', vi: 'lời cầu hôn trước, không còn được giữ' } },
];

export const gsDef: PairingDef<PrefInput> = {
	key: 'gs',
	code,
	messages,
	legend,
	example: EXAMPLE,
	parse: parsePref,
	format: formatPref,
	random: randomPref,
	inputLabel: {
		en: `n: proposers' lists "/" separated ; accepters' lists, each a permutation of 1..n best first, n <= ${PREF_MAX}`,
		vi: `n: danh sách bên cầu hôn cách nhau bởi "/" ; danh sách bên nhận, mỗi danh sách là hoán vị của 1..n, tốt nhất trước, n <= ${PREF_MAX}`,
	},
	sides: [
		{ en: 'girls (propose)', vi: 'nữ (cầu hôn)' },
		{ en: 'boys (accept)', vi: 'nam (nhận lời)' },
	],
	run: galeShapleySteps,
};
