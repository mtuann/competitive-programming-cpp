/** Demo: merging closed intervals [a, b] after sorting by start (touching intervals merge). */
import type { Mark } from '../../../kit/marks';
import type { Lang, Messages, Step } from '../../../kit/types';
import { lineOf, type EngineDemo } from '../../../kit/stepper/demo';
import { tlErrors } from '../labels';
import type { TlBand, TlFrame } from '../types';
import { formatIntervals, nameOf, parseIntervals, randomIntervals, type Interval } from './intervals';

export const MERGE_CODE = `vector<pair<int,int>> merge_all(vector<pair<int,int>> v) {  // closed [a, b]
    sort(v.begin(), v.end());                    // by start
    vector<pair<int,int>> out;
    for (auto [a, b] : v) {
        if (!out.empty() && a <= out.back().second)
            out.back().second = max(out.back().second, b);   // overlaps: extend
        else
            out.push_back({a, b});                // gap: start a new block
    }
    return out;
}`;

/** Reference: repeatedly merge any two overlapping intervals until none remain. */
export function bruteMerge(v: Interval[]): Interval[] {
	let cur = v.map(([a, b]) => [a, b] as Interval);
	let changed = true;
	while (changed) {
		changed = false;
		outer: for (let i = 0; i < cur.length; i++)
			for (let j = i + 1; j < cur.length; j++)
				if (cur[i][0] <= cur[j][1] && cur[j][0] <= cur[i][1]) {
					cur[i] = [Math.min(cur[i][0], cur[j][0]), Math.max(cur[i][1], cur[j][1])];
					cur.splice(j, 1);
					changed = true;
					break outer;
				}
	}
	return cur.sort((x, y) => x[0] - y[0]);
}

const text = {
	en: { input: 'input order', sorted: 'sorted by start a', merged: 'out (merged blocks)', cur: 'being examined', inBlock: 'inside a finished block', open: 'last block (still growing)', done: 'finished block' },
	vi: { input: 'thứ tự nhập', sorted: 'đã sắp theo a (bắt đầu)', merged: 'out (các khối đã gộp)', cur: 'đang xét', inBlock: 'thuộc một khối đã xong', open: 'khối cuối (còn mở rộng)', done: 'khối đã xong' },
} satisfies Record<Lang, Record<string, string>>;

export function* mergeIntervals(v: Interval[], lang: Lang): Generator<Step<TlFrame>> {
	const t = text[lang];
	const L = { sort: lineOf(MERGE_CODE, 'sort(v.begin()'), test: lineOf(MERGE_CODE, 'if (!out.empty()'), extend: lineOf(MERGE_CODE, 'out.back().second = max'), push: lineOf(MERGE_CODE, 'out.push_back({a, b})'), ret: lineOf(MERGE_CODE, 'return out') };
	const order = v.map((_, i) => i).sort((x, y) => v[x][0] - v[y][0] || v[x][1] - v[y][1] || x - y);
	const out: Interval[] = [];
	const blockOf = v.map(() => -1);

	const frame = (sorted: boolean, cur: number, final = false): TlFrame => {
		const ids = sorted ? order : v.map((_, i) => i);
		const bands: TlBand[] = out.map(([a, b], k) => ({ from: a, to: b, label: `[${a},${b}]`, mark: (k === out.length - 1 && !final ? 'candidate' : 'done') as Mark }));
		return {
			title: sorted ? t.sorted : t.input,
			closed: true,
			items: ids.map((i) => {
				let mark: Mark | undefined;
				if (blockOf[i] >= 0) mark = blockOf[i] === out.length - 1 && !final ? 'candidate' : 'visited';
				if (i === cur) mark = 'active';
				return { id: nameOf(i), from: v[i][0], to: v[i][1], mark };
			}),
			bands: sorted ? bands : undefined,
			bandsTitle: t.merged,
			markers: out.length && !final ? [{ at: out[out.length - 1][1], label: `out.back().second = ${out[out.length - 1][1]}`, mark: 'candidate' }] : [],
			stats: [{ label: 'out.size()', value: out.length, mark: 'done' }],
			legend: [
				{ mark: 'active', label: t.cur },
				{ mark: 'candidate', label: t.open },
				{ mark: 'visited', label: t.inBlock },
				{ mark: 'done', label: t.done },
			],
		};
	};

	yield { state: frame(false, -1), line: 1, msg: 'input', vars: { n: v.length } };
	yield { state: frame(true, -1), line: L.sort, msg: 'sorted', vars: { n: v.length } };
	for (const i of order) {
		const [a, b] = v[i];
		const last = out[out.length - 1];
		if (last && a <= last[1]) {
			const old = last[1];
			last[1] = Math.max(last[1], b);
			blockOf[i] = out.length - 1;
			yield {
				state: frame(true, i),
				line: L.extend,
				msg: b > old ? 'extend' : 'inside',
				vars: { a, b, 'out.back()': `[${last[0]},${last[1]}]` },
				args: { name: nameOf(i), old, end: last[1] },
			};
		} else {
			const prev = last ? last[1] : null;
			out.push([a, b]);
			blockOf[i] = out.length - 1;
			yield {
				state: frame(true, i),
				line: L.push,
				msg: prev === null ? 'first' : 'gap',
				vars: { a, b, 'out.size()': out.length },
				args: { name: nameOf(i), prev: prev ?? '' },
			};
		}
	}
	yield { state: frame(true, -1, true), line: L.ret, msg: 'done', vars: { 'out.size()': out.length }, args: { blocks: out.map(([a, b]) => `[${a},${b}]`).join(' ') } };
}

export const mergeMessages: Messages = {
	en: {
		input: '{n} closed intervals [a, b]. Goal: replace overlapping or touching ones by their union.',
		sorted: 'Sort by start a. Now any interval that overlaps the last block must overlap it at its right end.',
		first: '{name} = [{a}, {b}] starts the first block.',
		gap: '{name}: a = {a} > {prev}, the end of the last block. There is a gap, so the last block is final; start a new one at [{a}, {b}].',
		extend: '{name}: a = {a} ≤ {old}, it overlaps the last block. Extend its end to max({old}, {b}) = {end}.',
		inside: '{name}: a = {a} ≤ {old} and b = {b} ≤ {old}: it lies inside the last block, nothing changes.',
		done: 'Done: {blocks}. One pass after sorting: O(n log n).',
	},
	vi: {
		input: '{n} đoạn đóng [a, b]. Mục tiêu: thay các đoạn chồng nhau hoặc chạm nhau bằng hợp của chúng.',
		sorted: 'Sắp theo a (điểm bắt đầu). Khi đó mọi đoạn chồng với khối cuối đều phải chồng ở đầu phải của nó.',
		first: '{name} = [{a}, {b}] mở khối đầu tiên.',
		gap: '{name}: a = {a} > {prev}, là đầu phải của khối cuối. Có khoảng trống, nên khối cuối đã xong; mở khối mới [{a}, {b}].',
		extend: '{name}: a = {a} ≤ {old}, chồng với khối cuối. Kéo dài đầu phải thành max({old}, {b}) = {end}.',
		inside: '{name}: a = {a} ≤ {old} và b = {b} ≤ {old}: nằm gọn trong khối cuối, không đổi gì.',
		done: 'Xong: {blocks}. Một lượt duyệt sau khi sắp xếp: O(n log n).',
	},
};

export const mergeDemo: EngineDemo<Interval[], TlFrame> = {
	id: 'merge',
	code: MERGE_CODE,
	messages: mergeMessages,
	errors: tlErrors,
	fields: [{ key: 'v', label: { en: 'Intervals [a, b]', vi: 'Các đoạn [a, b]' }, hint: { en: 'pairs "a b", up to 10, 0 ≤ a ≤ b ≤ 30', vi: 'các cặp "a b", tối đa 10, 0 ≤ a ≤ b ≤ 30' } }],
	example: [
		[8, 10],
		[1, 3],
		[2, 6],
		[15, 18],
		[17, 20],
		[6, 7],
		[11, 12],
	],
	random: (rnd) => randomIntervals(rnd, undefined, 5, 22),
	format: (v) => ({ v: formatIntervals(v) }),
	parse: (raw) => parseIntervals(raw.v ?? '', true),
	run: (v, lang) => mergeIntervals(v, lang),
};
