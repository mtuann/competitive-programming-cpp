/**
 * Static figures and numbers of the Z-Function page (EN and VI). Step figures are steps of the strings
 * engine's Z demo (it runs templates/strings/z-function.cpp's lines) picked by their message; the overview
 * and the counterexample are frames built from the engine's zFunction. figures.test.ts asserts every
 * number the page prints. Convention: 0-based std::string, half-open s[l, r) and Z-box [l, r).
 */
import { collect, type Lang, type Step } from '../kit/types';
import { markRange, zFunction, type StrFrame } from '../engines/strings/types';
import { zPageCompareDemo, zPageDemo, COMPARE_EXAMPLE, Z_EXAMPLE } from './demos';

const T = {
	en: {
		s: 'string s',
		box: 'Z-box [4, 7): s[4, 7) = s[0, 3)',
		copy: 'the prefix s[0, 3), a copy of the box',
		z: 'z[i]',
		read: 'z[1] = 1 read',
		known: 'known without comparing',
		inBox: 'inside the Z-box',
		readL: 'value read: z[i − l]',
		iL: 'position i = 5 (k = i − l = 1)',
		ceS: 's = aaab, box [1, 3), i = 2',
		ceCopy: 'prefix copy: z[1] = 2 reaches past r',
		ceTrue: 'true z[2] = 1: s[3] = b ≠ s[1] = a',
		past: 'beyond r: never compared',
		wrong: 'uncapped copy claims 2',
		cap: 'capped at r − i = 1',
	},
	vi: {
		s: 'xâu s',
		box: 'hộp Z [4, 7): s[4, 7) = s[0, 3)',
		copy: 'tiền tố s[0, 3), bản sao của hộp',
		z: 'z[i]',
		read: 'đọc z[1] = 1',
		known: 'biết mà không cần so',
		inBox: 'nằm trong hộp Z',
		readL: 'giá trị được đọc: z[i − l]',
		iL: 'vị trí i = 5 (k = i − l = 1)',
		ceS: 's = aaab, hộp [1, 3), i = 2',
		ceCopy: 'bản sao tiền tố: z[1] = 2 vượt quá r',
		ceTrue: 'z[2] đúng = 1: s[3] = b ≠ s[1] = a',
		past: 'sau r: chưa từng được so',
		wrong: 'chép không chặn cho ra 2',
		cap: 'chặn bởi r − i = 1',
	},
} as const;

/** F1: inside the Z-box [4, 7) of aabcaabxaaaz, position 5 mirrors position 1 of the prefix. */
export function overview(lang: Lang): StrFrame {
	const t = T[lang];
	const s = Z_EXAMPLE;
	const z = zFunction(s).z;
	const l = 4;
	const r = 7;
	const i = 5;
	const k = i - l;
	const zRow = z.map((v, j) => (j <= i - 1 ? v : null));
	zRow[i] = Math.min(r - i, z[k]);
	return {
		rows: [
			{ title: t.s, values: [...s], box: { from: l, to: r - 1, label: t.box, mark: 'visited' }, marks: { [i]: 'active' }, pointers: [{ at: l, label: 'l', mark: 'visited' }, { at: i, label: 'i', mark: 'active' }, { at: r, label: 'r', mark: 'visited' }] },
			{ title: t.copy, values: [...s.slice(0, r - l)], offset: l, marks: { ...markRange(0, r - l - 1, 'range'), [k]: 'candidate' } },
			{ title: t.z, values: zRow, marks: { [k]: 'candidate', [i]: 'done' }, arcs: [{ from: k, to: i, label: `z[${k}]=${z[k]}`, mark: 'candidate' }] },
		],
		legend: [
			{ mark: 'visited', label: t.inBox },
			{ mark: 'candidate', label: t.readL },
			{ mark: 'active', label: t.iL },
			{ mark: 'done', label: t.known },
		],
		result: { z, l, r, i, k, zi: zRow[i] },
	};
}

/** F4: drop the cap r - i in the copy, and aaab gets z[2] = 2 instead of 1. */
export function counterexample(lang: Lang): StrFrame {
	const t = T[lang];
	const s = 'aaab';
	return {
		rows: [
			{ title: t.ceS, values: [...s], box: { from: 1, to: 2, mark: 'visited' }, marks: { 2: 'active', 3: 'bad' }, pointers: [{ at: 1, label: 'l', mark: 'visited' }, { at: 2, label: 'i', mark: 'active' }, { at: 3, label: 'r', mark: 'visited' }] },
			{ title: t.ceCopy, values: [...s.slice(0, 2)], offset: 2, marks: { 0: 'done', 1: 'bad' } },
			{ title: t.ceTrue, values: [0, 2, 1, 0], marks: { 2: 'done' } },
		],
		legend: [
			{ mark: 'visited', label: t.inBox },
			{ mark: 'done', label: t.cap },
			{ mark: 'bad', label: t.wrong },
		],
		result: { z: zFunction(s).z },
	};
}

type S = Step<StrFrame>;
const at = (steps: S[], pred: (s: S) => boolean, nth = 0) => {
	const idx = steps.map((s, k) => (pred(s) ? k : -1)).filter((k) => k >= 0);
	if (idx.length <= nth) throw new Error('figure step not found');
	return idx[nth];
};

/** Steps of the Z demo on aabcaabxaaaz shown by the worked example. */
export function zSteps() {
	const s = collect(zPageDemo.run(Z_EXAMPLE, 'en'));
	return {
		total: s.length,
		box1: at(s, (x) => x.msg === 'boxMoved' && x.vars?.i === 1),
		box4: at(s, (x) => x.msg === 'boxMoved' && x.vars?.i === 4),
		copy5: at(s, (x) => x.msg === 'copy' && x.vars?.i === 5),
		edge9: at(s, (x) => x.msg === 'copyEdge' && x.vars?.i === 9),
		box9: at(s, (x) => (x.msg === 'boxMoved' || x.msg === 'boxKept') && x.vars?.i === 9),
		done: s.length - 1,
	};
}

/** The naive-vs-Z figure: the last step of the compare demo on aaaaaaaaaaab. */
export function compareLast() {
	const s = collect(zPageCompareDemo.run(COMPARE_EXAMPLE, 'en'));
	return s.length - 1;
}

/** How Far It Scales: naive on a^n is n(n-1)/2 comparisons; Z at most 2n. Memory at n = 1e6. */
export function scale() {
	const rows = [1e3, 1e4, 1e5, 1e6].map((n) => ({ n, naive: (n * (n - 1)) / 2, z: 2 * n }));
	const N = 1e6;
	return { rows, memory: N + 4 * N, memoryBoth: N + 8 * N, memoryConcat: 2 * N + 1 + 4 * (2 * N + 1) };
}
