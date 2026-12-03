/**
 * Model and visualizer steps of the Inclusion-Exclusion page (bits engine): count_multiples_any of
 * templates/combinatorics/inclusion-exclusion-multiples.cpp. One row per subset mask (bit i = a[i] chosen),
 * cells: the lcm of the chosen values, the sign, floor(n / lcm) and the running total.
 */
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import template from '../../../../../templates/combinatorics/inclusion-exclusion-multiples.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import { marksIn, popcount, type BitRow, type BitsState } from '../engines/bits/bits';

export const PIE_CODE = extractBlock(template, 'long long count_multiples_any(');

export interface PieInput {
	n: number;
	a: number[];
}
/** Worked example: n = 20 and the primes 2, 3, 5 -> 14. */
export const EXAMPLE: PieInput = { n: 20, a: [2, 3, 5] };
/** The CSES sample. */
export const SAMPLE: PieInput = { n: 20, a: [2, 5] };

const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));

export interface MaskRow {
	mask: number;
	bits: number;
	/** lcm of the chosen values, or n + 1 when it went above n (the template's cap). */
	l: number;
	capped: boolean;
	cnt: number;
	sign: 1 | -1;
	total: number;
}

/** count_multiples_any with every intermediate row (numbers stay small: n <= 10^6 in the visualizer). */
export function pieRows({ n, a }: PieInput): MaskRow[] {
	const k = a.length;
	const rows: MaskRow[] = [];
	let total = 0;
	for (let mask = 1; mask < 1 << k; mask++) {
		let l = 1;
		for (let i = 0; i < k && l <= n; i++) {
			if (!((mask >> i) & 1)) continue;
			const step = a[i] / gcd(l, a[i]);
			if (l > Math.floor(n / step)) l = n + 1;
			else l *= step;
		}
		const cnt = Math.floor(n / l);
		const sign = popcount(mask) & 1 ? 1 : -1;
		total += sign * cnt;
		rows.push({ mask, bits: popcount(mask), l, capped: l > n, cnt, sign, total });
	}
	return rows;
}

export const pieAnswer = (input: PieInput) => pieRows(input).at(-1)?.total ?? 0;

/** Brute force: scan 1..n. */
export function pieBrute({ n, a }: PieInput): number {
	let c = 0;
	for (let x = 1; x <= n; x++) if (a.some((v) => x % v === 0)) c++;
	return c;
}

export const messages: Messages = {
	en: {
		start: 'total = 0. Each non-empty mask is one subset of a = [{list}]: bit i set means a[i] is chosen. There are 2^{k} − 1 = {masks} masks.',
		add: 'mask {mask} chooses {{chosen}}: lcm = {l}, and {cnt} numbers in [1, {n}] are multiples of {l}. {bits} chosen (odd): add. total = {total}.',
		sub: 'mask {mask} chooses {{chosen}}: lcm = {l}, and {cnt} numbers are multiples of {l}. {bits} chosen (even): subtract. total = {total}.',
		cap: 'mask {mask} chooses {{chosen}}: the lcm passed n = {n}, so the template stops multiplying (l = n + 1) and the term is 0. total stays {total}.',
		done: 'All masks done: {total} numbers in [1, {n}] are divisible by at least one of [{list}].',
	},
	vi: {
		start: 'total = 0. Mỗi mask khác 0 là một tập con của a = [{list}]: bit i bật nghĩa là chọn a[i]. Có 2^{k} − 1 = {masks} mask.',
		add: 'mask {mask} chọn {{chosen}}: lcm = {l}, và có {cnt} số trong [1, {n}] là bội của {l}. Chọn {bits} phần tử (lẻ): cộng. total = {total}.',
		sub: 'mask {mask} chọn {{chosen}}: lcm = {l}, và có {cnt} số là bội của {l}. Chọn {bits} phần tử (chẵn): trừ. total = {total}.',
		cap: 'mask {mask} chọn {{chosen}}: lcm đã vượt n = {n}, nên template dừng nhân (l = n + 1) và số hạng bằng 0. total vẫn là {total}.',
		done: 'Xét xong mọi mask: có {total} số trong [1, {n}] chia hết cho ít nhất một số trong [{list}].',
	},
};

/** Rows shown at once (older masks scroll out so the figure stays readable). */
const WINDOW = 7;

export function* pieSteps(input: PieInput, code = PIE_CODE): Generator<Step<BitsState>> {
	const { n, a } = input;
	const k = a.length;
	const line = lineFinder(code);
	const L = {
		start: line('__int128 total = 0;'),
		add: line('total += cnt;'),
		sub: line('total -= cnt;'),
		cap: line('if (l > n / step) l = n + 1;'),
		ret: line('return (long long)total;'),
	};
	const rows = pieRows(input);
	const list = a.join(', ');
	const headers = ['lcm', '±', 'n/lcm', 'total'];
	const toRow = (r: MaskRow, current: boolean): BitRow => {
		const cellMarks: (Mark | undefined)[] = r.capped ? ['bad', undefined, 'muted', undefined] : [undefined, r.sign > 0 ? 'done' : 'bad', undefined, undefined];
		if (current) cellMarks[3] = 'active';
		return {
			label: `mask ${r.mask}`,
			value: r.mask,
			note: '',
			mark: current ? 'active' : undefined,
			muted: !current && r.capped,
			cells: [r.capped ? `>${n}` : r.l, r.sign > 0 ? '+' : '−', r.cnt, r.total],
			cellMarks,
		};
	};
	const strip = (mask: number) => ({
		title: 'a[i]',
		values: [...a],
		subs: a.map((_, i) => `i=${i}`),
		marks: Object.fromEntries(a.map((_, i) => [i, (mask >> i) & 1 ? ('active' as Mark) : undefined])),
	});
	yield {
		state: { width: k, rows: [], cellHeaders: headers, strip: strip(0) },
		line: L.start,
		msg: 'start',
		vars: { n, total: 0 },
		args: { list, k, masks: (1 << k) - 1 },
	};
	for (let j = 0; j < rows.length; j++) {
		const r = rows[j];
		const shown = rows.slice(Math.max(0, j - WINDOW + 1), j + 1).map((x, idx, arr) => toRow(x, idx === arr.length - 1));
		const chosen = a.filter((_, i) => (r.mask >> i) & 1).join(', ');
		yield {
			state: { width: k, rows: shown, cellHeaders: headers, strip: strip(r.mask) },
			line: r.capped ? L.cap : r.sign > 0 ? L.add : L.sub,
			msg: r.capped ? 'cap' : r.sign > 0 ? 'add' : 'sub',
			vars: { mask: r.mask, l: r.capped ? `>${n}` : r.l, cnt: r.cnt, total: r.total },
			args: { chosen, bits: r.bits, n },
		};
	}
	const total = rows.at(-1)?.total ?? 0;
	const tail = rows.slice(Math.max(0, rows.length - WINDOW)).map((x) => toRow(x, false));
	if (tail.length) tail[tail.length - 1].cellMarks = [undefined, undefined, undefined, 'done'];
	yield {
		state: { width: k, rows: tail, cellHeaders: headers, strip: strip(0) },
		line: L.ret,
		msg: 'done',
		vars: { total },
		args: { n, list },
	};
}

/** Page-specific legend: the engine's generic labels ("bit cleared by the mask") do not fit PIE rows. */
export const pieLegend: Record<Lang, { mark: Mark; label: string }[]> = {
	en: [
		{ mark: 'active', label: 'current mask / its chosen a[i]' },
		{ mark: 'visited', label: 'bit 1: a[i] is chosen' },
		{ mark: 'done', label: 'added (odd subset) / the answer' },
		{ mark: 'bad', label: 'subtracted (even subset) / lcm > n' },
		{ mark: 'muted', label: 'term 0: lcm > n' },
	],
	vi: [
		{ mark: 'active', label: 'mask đang xét / các a[i] nó chọn' },
		{ mark: 'visited', label: 'bit 1: a[i] được chọn' },
		{ mark: 'done', label: 'cộng (tập lẻ) / đáp án' },
		{ mark: 'bad', label: 'trừ (tập chẵn) / lcm > n' },
		{ mark: 'muted', label: 'số hạng 0: lcm > n' },
	],
};

/** The legend items for the marks actually drawn by these steps. */
export function pieLegendOf(stepsIn: { state: BitsState }[], lang: Lang) {
	const used = new Set<Mark>();
	for (const s of stepsIn) for (const m of marksIn(s.state)) used.add(m);
	return pieLegend[lang].filter((it) => used.has(it.mark)).map((it) => ({ ...it }));
}
