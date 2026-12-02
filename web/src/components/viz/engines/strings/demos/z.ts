/**
 * Demos: Z-function with its [l, r) Z-box (z_function of templates/strings/z-function.cpp), and the naive
 * vs Z comparison counter (why the box makes the total work O(n)).
 */
import { lineFinder, type EngineDemo } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { strErrors, strLabels } from '../labels';
import { markRange, naiveZ, type Mark, type StrArc, type StrFrame, type StrPointer, type StrRow, type StrStep } from '../types';
import { MAX_S, chars, field, legendOf, naiveZCode, parseWord, randomPeriodic, zCode } from './common';

export const Z_CODE = zCode();
const line = lineFinder(Z_CODE);
export const Z_LINES = {
	init: line('int l = 0, r = 0;'),
	copy: line('if (i < r) z[i] = min(r - i, z[i - l]);'),
	cmp: line('while (i + z[i] < n && s[z[i]] == s[i + z[i]]) ++z[i];'),
	box: line('if (i + z[i] > r)'),
	set: line('r = i + z[i];'),
	ret: line('return z;'),
};

type Phase = { kind: 'start' } | { kind: 'copy'; from?: number } | { kind: 'cmp'; ok: boolean } | { kind: 'box'; moved: boolean } | { kind: 'end' };

/** Rows shared by both Z demos: s with the Z-box, s again under s[i], and z[]. */
function zRows(lang: Lang, s: string, z: (number | null)[], i: number, l: number, r: number, cur: number, ph: Phase): StrRow[] {
	const t = strLabels[lang];
	const n = s.length;
	const cs = chars(s);
	const sMarks: Record<number, Mark | undefined> = {};
	const cMarks: Record<number, Mark | undefined> = {};
	const zMarks: Record<number, Mark | undefined> = {};
	const zArcs: StrArc[] = [];
	const live = ph.kind !== 'start' && ph.kind !== 'end';
	if (live) {
		const known = ph.kind === 'copy' ? cur : 0;
		markRange(0, cur - 1, 'range', cMarks);
		markRange(i, i + cur - 1, 'range', sMarks);
		if (ph.kind === 'copy' && known > 0) markRange(0, known - 1, 'candidate', cMarks);
		if (ph.kind === 'cmp') {
			const c: Mark = ph.ok ? 'done' : 'bad';
			sMarks[i + cur] = c;
			cMarks[cur] = c;
		}
		if (ph.kind === 'copy' && ph.from !== undefined) {
			zArcs.push({ from: ph.from, to: i, label: `z[${ph.from}]=${z[ph.from]}`, mark: 'candidate' });
			zMarks[ph.from] = 'candidate';
		}
		zMarks[i] = ph.kind === 'box' ? 'done' : 'active';
	} else if (ph.kind === 'end') markRange(1, n - 1, 'done', zMarks);
	const pointers: StrPointer[] = [];
	if (live) pointers.push({ at: i, label: 'i', mark: 'active' });
	if (r > 0) pointers.push({ at: l, label: 'l', mark: 'visited' }, { at: r, label: 'r', mark: 'visited' });
	const rows: StrRow[] = [{ title: t.s, values: cs, marks: sMarks, box: r > l ? { from: l, to: r - 1, label: t.zbox, mark: 'visited' } : null, pointers }];
	if (live) rows.push({ title: t.prefixCopy, values: cs.slice(0, n - i), offset: i, shift: { label: `${t.shift} ${i}` }, marks: cMarks });
	rows.push({ title: t.z, values: [...z], marks: zMarks, arcs: zArcs });
	return rows;
}

export function* zRun(s: string, lang: Lang): Generator<StrStep> {
	const t = strLabels[lang];
	const n = s.length;
	const z: (number | null)[] = new Array(n).fill(null);
	z[0] = 0;
	let l = 0;
	let r = 0;
	let comparisons = 0;
	const legend = legendOf(lang, [
		['active', 'lCompare'],
		['visited', 'lBox'],
		['candidate', 'lCopy'],
		['range', 'lBorder'],
		['done', 'lMatch'],
		['bad', 'lMismatch'],
	]);
	const frame = (i: number, cur: number, ph: Phase): StrFrame => ({
		rows: zRows(lang, s, z, i, l, r, cur, ph),
		stats: [
			{ label: t.comparisons, value: comparisons, mark: comparisons <= 2 * n ? undefined : 'bad' },
			{ label: t.bound, value: 2 * n },
		],
		legend,
		result: { z: [...z], comparisons },
	});

	yield { state: frame(0, 0, { kind: 'start' }), line: Z_LINES.init, msg: 'start', args: { n } };
	for (let i = 1; i < n; i += 1) {
		let cur = 0;
		if (i < r) {
			cur = Math.min(r - i, z[i - l]!);
			z[i] = cur;
			yield { state: frame(i, cur, { kind: 'copy', from: i - l }), line: Z_LINES.copy, msg: cur === r - i ? 'copyEdge' : 'copy', vars: { i, l, r, 'z[i]': cur }, args: { k: i - l, zk: z[i - l]!, ri: r - i } };
		} else {
			z[i] = 0;
			yield { state: frame(i, 0, { kind: 'copy' }), line: Z_LINES.copy, msg: 'outside', vars: { i, l, r, 'z[i]': 0 } };
		}
		while (i + cur < n) {
			comparisons += 1;
			const ok = s[cur] === s[i + cur];
			yield { state: frame(i, cur, { kind: 'cmp', ok }), line: Z_LINES.cmp, msg: ok ? 'match' : 'mismatch', vars: { i, 'z[i]': cur }, args: { a: cur, b: i + cur, ca: s[cur], cb: s[i + cur], z1: cur + 1 } };
			if (!ok) break;
			cur += 1;
			z[i] = cur;
		}
		const moved = i + cur > r;
		if (moved) {
			l = i;
			r = i + cur;
		}
		yield { state: frame(i, cur, { kind: 'box', moved }), line: moved ? Z_LINES.set : Z_LINES.box, msg: moved ? 'boxMoved' : 'boxKept', vars: { i, 'z[i]': cur, l, r }, args: { end: i + cur } };
	}
	yield { state: frame(n, 0, { kind: 'end' }), line: Z_LINES.ret, msg: 'done', args: { z: z.join(' '), c: comparisons, n2: 2 * n } };
}

export const zMessages: Messages = {
	en: {
		start: 'z[i] is the length of the longest common prefix of s and s[i, n). The Z-box [l, r) is the match s[l, r) = s[0, r−l) that reaches furthest right so far; it starts empty.',
		copy: 'i = {i} is inside the box [{l}, {r}), so s[i, r) is a copy of s[{k}, n). Reuse z[{k}] = {zk}: it is smaller than r − i = {ri}, so z[{i}] = {zk} exactly.',
		copyEdge: 'i = {i} is inside the box [{l}, {r}): reuse z[{k}] = {zk}, capped at r − i = {ri}. Characters from r on were never seen, so keep comparing there.',
		outside: 'i = {i} is not inside the box (r = {r}), so nothing is known: z[{i}] starts at 0.',
		match: 's[{a}] = {ca} equals s[{b}] = {cb}: z[i] grows to {z1}.',
		mismatch: 's[{a}] = {ca} ≠ s[{b}] = {cb}: the match from i stops here.',
		boxMoved: 'The match reaches {end} > old r, so the box moves: [l, r) = [{l}, {r}). Every successful comparison pushed r right, so there are at most n of them.',
		boxKept: 'The match ends at {end}, not past r = {r}: the box stays.',
		done: 'Done: z = {z}. {c} comparisons, at most 2n = {n2}: each success moves r right (≤ n) and each i stops with at most one failure.',
	},
	vi: {
		start: 'z[i] là độ dài tiền tố chung dài nhất của s và s[i, n). Hộp Z [l, r) là đoạn khớp s[l, r) = s[0, r−l) vươn xa nhất về bên phải tới giờ; lúc đầu hộp rỗng.',
		copy: 'i = {i} nằm trong hộp [{l}, {r}), nên s[i, r) là bản sao của s[{k}, n). Dùng lại z[{k}] = {zk}: nhỏ hơn r − i = {ri}, nên z[{i}] = {zk} chính xác.',
		copyEdge: 'i = {i} nằm trong hộp [{l}, {r}): dùng lại z[{k}] = {zk}, chặn bởi r − i = {ri}. Các ký tự từ r trở đi chưa từng được xem, nên so tiếp từ đó.',
		outside: 'i = {i} không nằm trong hộp (r = {r}), nên chưa biết gì: z[{i}] bắt đầu từ 0.',
		match: 's[{a}] = {ca} bằng s[{b}] = {cb}: z[i] tăng lên {z1}.',
		mismatch: 's[{a}] = {ca} ≠ s[{b}] = {cb}: đoạn khớp từ i dừng ở đây.',
		boxMoved: 'Đoạn khớp vươn tới {end} > r cũ, nên hộp dời đi: [l, r) = [{l}, {r}). Mỗi phép so sánh thành công đẩy r sang phải, nên có không quá n lần như vậy.',
		boxKept: 'Đoạn khớp kết thúc ở {end}, không vượt r = {r}: hộp giữ nguyên.',
		done: 'Xong: z = {z}. {c} phép so sánh, không quá 2n = {n2}: mỗi lần thành công đẩy r sang phải (≤ n) và mỗi i dừng với tối đa một lần thất bại.',
	},
};

export const zDemo: EngineDemo<string, StrFrame> = {
	id: 'str-z',
	code: Z_CODE,
	messages: zMessages,
	errors: strErrors,
	fields: [{ key: 's', ...field('String s', 'Xâu s', '2–16 letters a–z', '2–16 chữ cái a–z') }],
	example: 'aabxaabxaab',
	random: (rnd) => randomPeriodic(rnd, 8, 12),
	format: (s) => ({ s }),
	parse: (raw) => parseWord(raw.s, 2, MAX_S),
	run: zRun,
};

/* ------------------------------------------------------------------ naive vs Z */

export const Z_COMPARE_CODE = naiveZCode();
const cline = lineFinder(Z_COMPARE_CODE);
export const Z_COMPARE_LINES = {
	naive: cline('// naive (not in templates/)'),
	copy: cline('if (i < r) z[i] = min(r - i, z[i - l]);'),
	ret: cline('return z;'),
};

export function* zCompareRun(s: string, lang: Lang): Generator<StrStep> {
	const t = strLabels[lang];
	const n = s.length;
	const zFinal = naiveZ(s).z;
	const z: (number | null)[] = new Array(n).fill(null);
	z[0] = 0;
	const naiveAt: (number | null)[] = new Array(n).fill(null);
	const zAt: (number | null)[] = new Array(n).fill(null);
	naiveAt[0] = 0;
	zAt[0] = 0;
	let naiveTotal = 0;
	let zTotal = 0;
	let l = 0;
	let r = 0;
	const legend = legendOf(lang, [
		['visited', 'lBox'],
		['range', 'lMatch'],
		['active', 'lCompare'],
		['bad', 'lMismatch'],
	]);
	const frame = (i: number, ph: Phase): StrFrame => {
		const rows = zRows(lang, s, z, i, l, r, ph.kind === 'box' ? z[i]! : 0, ph);
		const wm = (): Record<number, Mark | undefined> => (ph.kind === 'box' ? { [i]: 'active' } : {});
		rows.push({ title: t.naiveRow, values: [...naiveAt], marks: wm(), indexBase: null }, { title: t.zRow, values: [...zAt], marks: wm(), indexBase: null });
		return {
			rows,
			stats: [
				{ label: t.naiveTotal, value: naiveTotal, mark: naiveTotal > 2 * n ? 'bad' : undefined },
				{ label: t.zTotal, value: zTotal, mark: 'done' },
				{ label: t.bound, value: 2 * n },
			],
			legend,
			result: { z: [...z], naive: naiveTotal, zWork: zTotal },
		};
	};
	yield { state: frame(0, { kind: 'start' }), line: Z_COMPARE_LINES.naive, msg: 'start', args: { n } };
	for (let i = 1; i < n; i += 1) {
		// naive: compare from 0
		const naive = zFinal[i] + (i + zFinal[i] < n ? 1 : 0);
		// Z: start from the box
		const start = i < r ? Math.min(r - i, z[i - l]!) : 0;
		let cur = start;
		let work = 0;
		while (i + cur < n) {
			work += 1;
			if (s[cur] !== s[i + cur]) break;
			cur += 1;
		}
		z[i] = cur;
		naiveAt[i] = naive;
		zAt[i] = work;
		naiveTotal += naive;
		zTotal += work;
		const inBox = i < r;
		const msg = inBox ? (work === 0 ? 'freeEnd' : start > 0 ? 'skip' : 'inBoxZero') : 'fresh';
		const oldL = l;
		const oldR = r;
		if (i + cur > r) {
			l = i;
			r = i + cur;
		}
		yield {
			state: frame(i, { kind: 'box', moved: r !== oldR }),
			line: inBox ? Z_COMPARE_LINES.copy : Z_COMPARE_LINES.naive,
			msg,
			vars: { i, 'z[i]': cur, l, r },
			args: { naive, work, start, ol: oldL, or: oldR, saved: naive - work, zi: cur },
		};
	}
	yield { state: frame(n, { kind: 'end' }), line: Z_COMPARE_LINES.ret, msg: 'done', args: { a: naiveTotal, b: zTotal, n2: 2 * n } };
}

export const zCompareMessages: Messages = {
	en: {
		start: 'Same z[] two ways. Naive: for every i compare s[0, n) with s[i, n) from scratch. Z-function: start from what the box [l, r) already proves. Count the character comparisons of both.',
		fresh: 'i = {i} is outside the box: both methods compare from scratch, {naive} comparison(s) each. z[{i}] = {zi}.',
		skip: 'i = {i} is inside the box [{ol}, {or}): Z starts at {start} known characters and needs only {work} comparison(s); naive needs {naive}, saving {saved}.',
		inBoxZero: 'i = {i} is inside the box, but the copied value is 0: Z needs {work} comparison(s), naive {naive}.',
		freeEnd: 'i = {i}: the box already reaches the end of s, so z[{i}] = {zi} costs the Z-function 0 comparisons; naive pays {naive}.',
		done: 'Total: naive {a} comparisons (up to n²/2 on strings like aaaa…), Z-function {b}, never more than 2n = {n2}.',
	},
	vi: {
		start: 'Cùng một mảng z[] theo hai cách. Ngây thơ: với mỗi i so s[0, n) với s[i, n) từ đầu. Hàm Z: bắt đầu từ những gì hộp [l, r) đã chứng minh. Đếm số phép so sánh ký tự của cả hai.',
		fresh: 'i = {i} nằm ngoài hộp: cả hai cách đều so từ đầu, mỗi cách {naive} phép so sánh. z[{i}] = {zi}.',
		skip: 'i = {i} nằm trong hộp [{ol}, {or}): hàm Z bắt đầu với {start} ký tự đã biết và chỉ cần {work} phép so sánh; cách ngây thơ cần {naive}, tiết kiệm {saved}.',
		inBoxZero: 'i = {i} nằm trong hộp nhưng giá trị chép được là 0: hàm Z cần {work} phép so sánh, ngây thơ cần {naive}.',
		freeEnd: 'i = {i}: hộp đã chạm cuối s, nên z[{i}] = {zi} không tốn phép so sánh nào với hàm Z; cách ngây thơ tốn {naive}.',
		done: 'Tổng: ngây thơ {a} phép so sánh (tới n²/2 với xâu kiểu aaaa…), hàm Z {b}, không bao giờ quá 2n = {n2}.',
	},
};

export const zCompareDemo: EngineDemo<string, StrFrame> = {
	id: 'str-z-compare',
	code: Z_COMPARE_CODE,
	messages: zCompareMessages,
	errors: strErrors,
	fields: [{ key: 's', ...field('String s', 'Xâu s', '2–16 letters a–z', '2–16 chữ cái a–z') }],
	example: 'aaaaaaaaaaab',
	random: (rnd) => randomPeriodic(rnd, 10, 14),
	format: (s) => ({ s }),
	parse: (raw) => parseWord(raw.s, 2, MAX_S),
	run: zCompareRun,
};
