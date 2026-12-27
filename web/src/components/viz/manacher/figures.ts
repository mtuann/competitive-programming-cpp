/**
 * Static figures and numbers of the Palindromes page (EN and VI import the same functions). Step figures
 * are steps of the Manacher demo (demo.ts runs the lines of templates/strings/manacher.cpp) on
 * abaxabaxabb, picked by message; the overview and the counterexample are frames built here.
 * figures.test.ts asserts every number the page prints. Convention: 0-based std::string, inclusive [l, r].
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark, StrFrame } from '../engines/strings/types';
import { EXAMPLE, manacher, manacherDemo } from './demo';

const T = {
	en: {
		s: 'string s',
		box: 'palindrome s[0, 6], center c = 3',
		atJ: 'pal. at j = 1',
		atI: 'its mirror at i = 5',
		lBox: 'a known palindrome [l, r]',
		lJ: 'palindrome around the mirror j',
		lI: 'the same letters reflected around i',
		ceBox: 'box [1, 9] (center 5)',
		ceJ: 'd1[3] = 4: s[0, 6]',
		ceI: 'copied without the min: s[4, 10]',
		lCe: 's[0] = a would have to equal s[10] = b',
		lCeJ: 'palindrome at the mirror j = 3, sticking out of the box',
	},
	vi: {
		s: 'xâu s',
		box: 'xâu đối xứng s[0, 6], tâm c = 3',
		atJ: 'đối xứng tại j = 1',
		atI: 'ảnh của nó tại i = 5',
		lBox: 'một xâu đối xứng đã biết [l, r]',
		lJ: 'xâu đối xứng quanh tâm đối xứng j',
		lI: 'cùng các chữ đó phản chiếu quanh i',
		ceBox: 'hộp [1, 9] (tâm 5)',
		ceJ: 'd1[3] = 4: s[0, 6]',
		ceI: 'chép không có min: s[4, 10]',
		lCe: 's[0] = a phải bằng s[10] = b',
		lCeJ: 'xâu đối xứng tại tâm đối xứng j = 3, thò ra ngoài hộp',
	},
} as const;

/** F1: inside a palindrome [l, r] the string reads the same around c; a palindrome around j = 2c - i
 *  appears again, reflected, around i. */
export function overview(lang: Lang): StrFrame {
	const t = T[lang];
	const marks: Record<number, Mark | undefined> = { 0: 'candidate', 1: 'candidate', 2: 'candidate', 4: 'range', 5: 'range', 6: 'range' };
	return {
		rows: [
			{
				title: t.s,
				values: [...EXAMPLE],
				marks,
				box: { from: 0, to: 6, label: t.box, mark: 'visited' },
				brackets: [
					{ from: 0, to: 2, label: t.atJ, mark: 'candidate' },
					{ from: 4, to: 6, label: t.atI, mark: 'range' },
				],
				arcs: [{ from: 1, to: 5, mark: 'candidate' }],
				pointers: [
					{ at: 1, label: 'j', mark: 'candidate' },
					{ at: 3, label: 'c', mark: 'visited' },
					{ at: 5, label: 'i', mark: 'active' },
				],
			},
		],
		legend: [
			{ mark: 'visited', label: t.lBox },
			{ mark: 'candidate', label: t.lJ },
			{ mark: 'range', label: t.lI },
		],
	};
}

/** F4: copying d1[j] without the min(…, r − i + 1) claims d1[7] = 4 in abaxabaxabb, but s[4, 10] = abaxabb is not a palindrome. */
export function counterexample(lang: Lang): StrFrame {
	const t = T[lang];
	return {
		rows: [
			{
				title: t.s,
				values: [...EXAMPLE],
				marks: { 0: 'bad', 10: 'bad', 4: 'range', 5: 'range', 6: 'range', 7: 'range', 8: 'range', 9: 'range' },
				box: { from: 1, to: 9, label: t.ceBox, mark: 'visited' },
				brackets: [
					{ from: 0, to: 6, label: t.ceJ, mark: 'candidate' },
					{ from: 4, to: 10, label: t.ceI, mark: 'bad' },
				],
				arcs: [{ from: 3, to: 7, label: 'd1[3]=4', mark: 'candidate' }],
				pointers: [
					{ at: 3, label: 'j', mark: 'candidate' },
					{ at: 7, label: 'i', mark: 'active' },
				],
			},
		],
		legend: [
			{ mark: 'candidate', label: t.lCeJ },
			{ mark: 'bad', label: t.lCe },
		],
	};
}

type S = Step<StrFrame>;
const at = (steps: S[], pred: (s: S) => boolean, nth = 0) => {
	const idx = steps.map((s, k) => (pred(s) ? k : -1)).filter((k) => k >= 0);
	if (idx.length <= nth) throw new Error('figure step not found');
	return idx[nth];
};

/** Steps of the demo on abaxabaxabb shown by the worked example (odd pass, then the end). */
export function exampleSteps() {
	const s = collect(manacherDemo.run(EXAMPLE, 'en'));
	const odd = (k: number) => k < at(s, (x) => x.msg === 'doneOdd');
	return {
		total: s.length,
		set3: at(s, (x) => x.msg === 'moved' && x.vars?.i === 3),
		inside4: at(s, (x, ) => x.msg === 'inside' && x.vars?.i === 4),
		edge5: at(s, (x) => x.msg === 'edge' && x.vars?.i === 5),
		moved5: at(s, (x) => x.msg === 'moved' && x.vars?.i === 5),
		clip7: at(s, (x) => x.msg === 'clip' && x.vars?.i === 7),
		doneOdd: at(s, (x) => x.msg === 'doneOdd'),
		done: s.length - 1,
		odd,
	};
}

/** Step 6 of the worked example: the even pass copies d2[2] to i = 6 (mirror l + r - i + 1). */
export const EVEN_EXAMPLE = 'abbaabba';
export function evenMirrorStep() {
	const s = collect(manacherDemo.run(EVEN_EXAMPLE, 'en'));
	const even = at(s, (x) => x.msg === 'doneOdd');
	return at(s, (x) => x.msg === 'edge' && x.vars?.i === 6 && s.indexOf(x) > even);
}

/** How Far It Scales: n = 10^6 (CSES Longest Palindrome). */
export function scale() {
	const rows = [1e3, 1e4, 1e5, 1e6].map((n) => ({
		n,
		// expanding around all 2n - 1 centers of a^n: exactly n(n - 1)/2 comparisons (all succeed)
		brute: (n * (n - 1)) / 2,
		// Manacher: at most 2n comparisons per pass, two passes
		manacher: 4 * n,
	}));
	const N = 1e6;
	return { rows, memory: N + 4 * N + 4 * N, expandAll: bruteCountAll };
}

/** Exact number of character comparisons of "expand around every center" (successes + one failure per center). */
export function bruteCountAll(s: string) {
	const n = s.length;
	let c = 0;
	for (let i = 0; i < n; i++) {
		let k = 1;
		while (i - k >= 0 && i + k < n) {
			c++;
			if (s[i - k] !== s[i + k]) break;
			k++;
		}
		k = 0;
		while (i - k - 1 >= 0 && i + k < n) {
			c++;
			if (s[i - k - 1] !== s[i + k]) break;
			k++;
		}
	}
	return c;
}

export { manacher };
