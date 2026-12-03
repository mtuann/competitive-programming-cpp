/**
 * Static figures of the Skip Lists page (EN and VI): the step indices of the worked example (shown with
 * SkipFrameFig) and the two shapes drawn with SkipView: keys 1..8 with height 1 + trailing zero bits (the perfect
 * lanes of the overview) and odd keys with the same rule (every height 1, the counterexample). Every number printed
 * on the page is asserted in skiplist.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { drawList, EXAMPLE, SkipList, skipSteps, type SkipFrame } from './skiplist';

/** Indices (into the steps of EXAMPLE) of the step figures. */
export function stepIndex() {
	const steps = collect(skipSteps(EXAMPLE, 'en'));
	const at = (msg: string, from = 0) => steps.findIndex((s, i) => i >= from && s.msg === msg);
	const insStart = steps.findIndex((s) => s.msg === 'start' && s.vars?.x === 40 && s.args?.op === '+');
	const erStart = steps.findIndex((s) => s.msg === 'start' && s.vars?.x === 25);
	return {
		total: steps.length,
		initial: 0,
		ceil: at('ceil.res'),
		insStart,
		insHeight: at('ins.height'),
		insDone: at('ins.done'),
		erStart,
		erFound: at('er.found'),
		erShrink: at('er.shrink'),
		floor: at('floor.res'),
	};
}

const PT = {
	en: {
		perfect: 'Keys 1..8, height = 1 + trailing zero bits of x',
		flat: 'Odd keys, the same rule: every height is 1',
	},
	vi: {
		perfect: 'Khóa 1..8, chiều cao = 1 + số bit 0 cuối của x',
		flat: 'Khóa lẻ, cùng quy tắc: mọi chiều cao bằng 1',
	},
} satisfies Record<Lang, Record<string, string>>;

/** Height from the key (the counterexample's rule): 1 + number of trailing zero bits. */
export const keyHeight = (x: number) => {
	let h = 1;
	while (x > 0 && x % 2 === 0) (x /= 2), h++;
	return h;
};

/** Search path of x as cell marks (visited cells, the final predecessor per level as candidate). */
function pathMarks(s: SkipList, x: number) {
	const cells: Record<string, Mark> = {};
	let v = 0;
	let comps = 0;
	for (let l = s.top - 1; l >= 0; l--) {
		for (;;) {
			const w = s.next(v, l);
			if (w) comps++;
			if (w && s.key[w] < x) {
				cells[`${v},${l}`] = 'visited';
				v = w;
			} else break;
		}
		cells[`${v},${l}`] = 'candidate';
	}
	return { cells, comps, found: s.next(v, 0) };
}

/** The two shapes of the idea / counterexample: keys 1..8 (search 8) or odd keys 1..15 (search 15). */
export function shapeFigure(lang: Lang, kind: 'perfect' | 'flat'): SkipFrame & { comps: number; heights: number[] } {
	const xs = kind === 'perfect' ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 3, 5, 7, 9, 11, 13, 15];
	const s = new SkipList(xs.map((x) => ({ x, h: keyHeight(x) })));
	const { cells, comps, found } = pathMarks(s, xs[xs.length - 1]);
	const f = drawList(s, lang, { cells, towers: { [found]: 'done' } });
	f.title = PT[lang][kind];
	return { ...f, comps, heights: xs.map(keyHeight) };
}
