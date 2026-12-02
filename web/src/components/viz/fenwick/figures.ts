/**
 * Figures of the Fenwick page (EN and VI import the same functions). Step figures are steps of the
 * visualizer's generator on the worked example, found by what they show; the lowbit figures are steps of the
 * bits engine's lowbit walk on the same template; the counterexample is computed by running the wrong loop.
 * figures.test.ts asserts every number the page prints.
 */
import { lowbitWalk } from '../engines/bits/demos';
import type { ApFrame } from '../engines/array-pointers/types';
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { blocksFrame, buildBit, EXAMPLE, fenwickSteps, FW_CODE, lowbit, queryPath, updatePath } from './fenwick-ops';

export const exampleSteps = () => collect(fenwickSteps(EXAMPLE, 'en'));

function find(msg: string, op: string, k?: number): number {
	const i = exampleSteps().findIndex((s) => s.msg === msg && s.args?.op === op && (k === undefined || s.args?.k === k));
	if (i < 0) throw new Error(`no step ${msg} ${op} ${k ?? ''}`);
	return i;
}

/** Step indices of the worked example figures. */
export function workedSteps() {
	return {
		qStart: find('q.start', '?6'),
		q6: find('q.add', '?6', 6),
		qDone: find('q.done', '?6'),
		u6: find('u.add', '4+3', 6),
		uDone: find('u.done', '4+3'),
		rangeL: find('q.doneL', '?2..6'),
		rangeDone: find('r.done', '?2..6'),
	};
}

/** The overview: every block of the example array. */
export const overview = (lang: Lang) => blocksFrame(EXAMPLE.a, lang);

/** lowbit as bits: the query walk from tree position 7 (sum_prefix(6)) and the update walk from 5 (add(4, ·)), n = 8, 4 bit columns. */
export const lowbitQuerySteps = () => collect(lowbitWalk(7, 4, FW_CODE, 'query', 8));
export const lowbitUpdateSteps = () => collect(lowbitWalk(5, 4, FW_CODE, 'update', 8));
export function lowbitFigures() {
	const q = lowbitQuerySteps();
	const u = lowbitUpdateSteps();
	return {
		neg6: q.findIndex((s) => s.msg === 'lb.neg' && s.args?.idx === 6),
		carry5: u.findIndex((s) => s.msg === 'up.next' && s.args?.idx === 5),
	};
}

/** Numbers of the worked example, for the text and the test. pathK / prefix are by TREE position (public index + 1). */
export function exampleNumbers() {
	const a = EXAMPLE.a;
	const bit = buildBit(a);
	const after = [...a];
	after[4] += 3;
	const prefix = (arr: number[], r: number) => arr.slice(0, r).reduce((x, y) => x + y, 0);
	return {
		bit: bit.slice(1),
		blocks: Array.from({ length: a.length }, (_, k) => [k + 1 - lowbit(k + 1) + 1, k + 1]),
		path7: queryPath(7),
		prefix7: prefix(a, 7),
		path5: updatePath(5, 8),
		bitAfter: buildBit(after).slice(1),
		prefix7after: prefix(after, 7),
		path2: queryPath(2),
		prefix2after: prefix(after, 2),
		range37: prefix(after, 7) - prefix(after, 2),
		path13: queryPath(13),
	};
}

/**
 * Counterexample: an update that walks DOWN (idx -= lowbit) like the query. add(4, +3) (tree position 5) then changes
 * bit[5] and bit[4]; bit[4] covers a[0..3], which does not contain a[4], while bit[6] and bit[8] (which do) are missed.
 */
export function wrongDirection(lang: Lang) {
	const a = EXAMPLE.a;
	const good = buildBit(a);
	const bad = [...good];
	for (let k = 5; k > 0; k -= lowbit(k)) bad[k] += 3;
	for (const k of updatePath(5, 8)) good[k] += 3;
	const pre = (bit: number[], r: number) => queryPath(r).reduce((s, k) => s + bit[k], 0);
	const T = {
		en: { title: 'add(4, +3) walking down: idx = 5, 4', row: 'a, blocks touched', bit: 'bit after the wrong add' },
		vi: { title: 'add(4, +3) đi xuống: idx = 5, 4', row: 'a, các khối bị đụng', bit: 'bit sau phép add sai' },
	}[lang];
	const brackets = [
		{ from: 4, to: 4, label: 'bit[5]', mark: 'done' as Mark },
		{ from: 0, to: 3, label: 'bit[4]', mark: 'bad' as Mark },
		{ from: 4, to: 5, label: 'bit[6]?', mark: 'muted' as Mark },
		{ from: 0, to: 7, label: 'bit[8]?', mark: 'muted' as Mark },
	];
	const frame: ApFrame = {
		rows: [
			{ title: T.row, values: [...a.slice(0, 4), a[4] + 3, ...a.slice(5)], indexBase: 0, marks: { 4: 'active' }, brackets },
			{ title: T.bit, values: bad.slice(1), indexBase: 1, marks: { 3: 'bad', 4: 'done', 5: 'muted', 7: 'muted' } },
		],
	};
	return {
		frame,
		wrong: { p4: pre(bad, 4), p6: pre(bad, 6), p8: pre(bad, 8) },
		right: { p4: pre(good, 4), p6: pre(good, 6), p8: pre(good, 8) },
		title: T.title,
	};
}

/**
 * How Far It Scales at the CSES limits (n, q = 2e5): memory of `bit` (n + 1 long long) plus the copy of the
 * array the solution keeps, against 256 MB; cells read per operation and in total.
 */
export function scaleNumbers(n = 200000, q = 200000) {
	const bitBytes = 8 * (n + 1);
	const arrayBytes = 8 * (n + 1);
	const perOp = Math.floor(Math.log2(n)) + 1;
	return {
		bitBytes,
		totalBytes: bitBytes + arrayBytes,
		percentOfLimit: (100 * (bitBytes + arrayBytes)) / (256 * 1024 * 1024),
		perOp,
		build: n * perOp,
		worstTotal: n * perOp + q * 2 * perOp,
		naive: n * q,
	};
}

/** k-th descent ("smallest p with prefix(p) >= k") on a Fenwick array of non-negative counts; returns the trace. */
export function kthDescent(bit: number[], n: number, k: number) {
	let pos = 0;
	let rest = k;
	const trace: { step: number; probe: number; value: number | null; taken: boolean }[] = [];
	for (let step = 1 << Math.floor(Math.log2(n)); step > 0; step >>= 1) {
		const probe = pos + step;
		if (probe > n) {
			trace.push({ step, probe, value: null, taken: false });
			continue;
		}
		const taken = bit[probe] < rest;
		trace.push({ step, probe, value: bit[probe], taken });
		if (taken) (rest -= bit[probe]), (pos = probe);
	}
	return { answer: pos + 1, trace };
}

/** Linear build: bit[i] += a[i], then push bit[i] into bit[i + lowbit(i)]. */
export function linearBuild(a: number[]) {
	const n = a.length;
	const bit = [0, ...a];
	for (let i = 1; i <= n; i++) {
		const j = i + lowbit(i);
		if (j <= n) bit[j] += bit[i];
	}
	return bit;
}

/** Numbers of the Going Deeper variants, for the text and the test. */
export function deeperNumbers() {
	// range add + point query on n = 7: [2, 5] += 3, [4, 7] += 2
	const n = 7;
	const d = new Array<number>(n + 2).fill(0);
	const rangeAdd = (l: number, r: number, v: number) => {
		d[l] += v;
		d[r + 1] -= v;
	};
	rangeAdd(2, 5, 3);
	rangeAdd(4, 7, 2);
	const diff = d.slice(1, n + 1);
	const values: number[] = [];
	diff.reduce((s, x) => (values.push(s + x), s + x), 0);
	// two BITs: B1 = d_i, B2 = (i - 1) d_i; pref(x) = x * sum(B1, x) - sum(B2, x)
	const pref = (x: number) => {
		let s1 = 0;
		let s2 = 0;
		for (let i = 1; i <= x; i++) (s1 += d[i]), (s2 += (i - 1) * d[i]);
		return { s1, s2, value: x * s1 - s2 };
	};
	// inversions of [3, 1, 2, 2] with a counting Fenwick tree
	const arr = [3, 1, 2, 2];
	const cnt = new Array<number>(5).fill(0);
	const inv: number[] = [];
	arr.forEach((v, seen) => {
		const notGreater = cnt.slice(1, v + 1).reduce((x, y) => x + y, 0);
		inv.push(seen - notGreater);
		cnt[v] += 1;
	});
	const counts = EXAMPLE.a;
	return {
		diff,
		values,
		pref5: pref(5),
		inversions: inv,
		totalInversions: inv.reduce((x, y) => x + y, 0),
		kth12: kthDescent(buildBit(counts), counts.length, 12),
		linear: linearBuild(counts).slice(1),
	};
}
