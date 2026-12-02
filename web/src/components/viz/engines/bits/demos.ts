/**
 * Demo generators for the bits engine. The code panels come from repository templates
 * (pages pass the extracted code in; see BitsDemo.svelte and bits.test.ts):
 *   submasks  - templates/foundations/bit-tricks.cpp, for_each_submask
 *   lowbit    - templates/data-structures/fenwick-point-prefix.cpp, sum_prefix / add
 *   sos       - templates/dp/sos-dp-zeta.cpp, subset_zeta_transform
 */
import type { Mark } from '../../kit/marks';
import type { Messages, Step } from '../../kit/types';
import { dedent, extractBlock, lineFinder } from '../../kit/stepper/code';
import { bitAt, lowbit, popcount, toBinary, type BitRow, type BitsState } from './bits';

export const extractSubmask = (template: string) => extractFrom(template, 'template <class F>', 'void for_each_submask(');

/** From the line with `first` (that is followed by a line containing `marker`) to the closing brace at column 0. */
function extractFrom(template: string, first: string, marker: string): string {
	const lines = template.split('\n');
	const start = lines.findIndex((l, k) => l.includes(first) && (lines[k + 1] ?? '').includes(marker));
	if (start < 0) return template;
	const end = lines.findIndex((l, k) => k > start && l === '}');
	return lines.slice(start, end + 1).join('\n');
}

export const extractSumPrefix = (template: string) => dedent(extractBlock(template, 'long long sum_prefix(int idx) const {'));
export const extractAdd = (template: string) => dedent(extractBlock(template, 'void add(int idx, long long delta) {'));
export const extractSos = (template: string) => extractFrom(template, 'template <class T>', 'void subset_zeta_transform(');

/** Bits that differ between a and b, marked as 'candidate' ("changed"). */
function changed(a: number, b: number, width: number, mark: Mark = 'candidate'): Record<number, Mark> {
	const out: Record<number, Mark> = {};
	for (let i = 0; i < width; i++) if (bitAt(a, i) !== bitAt(b, i)) out[i] = mark;
	return out;
}

/* ------------------------------------------------------------------ submask enumeration */

export const submaskMessages: Messages = {
	en: {
		'sm.visit': 'f({sub}) is called: {bin} uses only bits of mask = {maskBin}. Submask #{count}.',
		'sm.minus': 'sub − 1 = {m1}: the lowest 1 of sub turns into 0 and every bit below it turns into 1 (purple).',
		'sm.and': '(sub − 1) & mask = {next}: bits outside the mask (red) are cleared, so the result is the next smaller submask.',
		'sm.stop': 'sub = 0 was the last submask: break. mask = {mask} has {count} = 2^{pc} submasks.',
	},
	vi: {
		'sm.visit': 'Gọi f({sub}): {bin} chỉ dùng các bit của mask = {maskBin}. Đây là submask thứ {count}.',
		'sm.minus': 'sub − 1 = {m1}: bit 1 thấp nhất của sub thành 0 và mọi bit thấp hơn thành 1 (màu tím).',
		'sm.and': '(sub − 1) & mask = {next}: các bit nằm ngoài mask (màu đỏ) bị xóa, nên kết quả là submask nhỏ hơn kế tiếp.',
		'sm.stop': 'sub = 0 là submask cuối cùng: dừng (break). mask = {mask} có {count} = 2^{pc} submask.',
	},
};

export function* submasks(mask: number, width: number, code: string): Generator<Step<BitsState>> {
	const line = lineFinder(code);
	const found: number[] = [];
	const strip = (activeLast: boolean) => ({
		values: [...found],
		subs: found.map((v) => toBinary(v, width)),
		marks: activeLast && found.length ? { [found.length - 1]: 'active' as Mark } : {},
	});
	const maskRow: BitRow = { label: 'mask', value: mask };
	for (let sub = mask; ; sub = (sub - 1) & mask) {
		found.push(sub);
		yield {
			state: { width, rows: [maskRow, { label: 'sub', value: sub, mark: 'active' }], strip: strip(true) },
			line: line('f(sub);'),
			msg: 'sm.visit',
			vars: { mask, sub, count: found.length },
			args: { bin: toBinary(sub, width), maskBin: toBinary(mask, width) },
		};
		if (sub === 0) break;
		const m1 = sub - 1;
		const next = m1 & mask;
		yield {
			state: {
				width,
				rows: [maskRow, { label: 'sub', value: sub, mark: 'active' }, { label: 'sub − 1', value: m1, bitMarks: changed(sub, m1, width) }],
				strip: strip(false),
			},
			line: line('sub = (sub - 1) & mask'),
			msg: 'sm.minus',
			vars: { mask, sub, 'sub - 1': m1 },
			args: { m1 },
		};
		const cleared: Record<number, Mark> = {};
		for (let i = 0; i < width; i++) if (bitAt(m1, i) && !bitAt(mask, i)) cleared[i] = 'bad';
		yield {
			state: {
				width,
				rows: [
					maskRow,
					{ label: 'sub − 1', value: m1, bitMarks: cleared },
					{ label: '(sub−1) & mask', value: next, result: true },
				],
				strip: strip(false),
			},
			line: line('sub = (sub - 1) & mask'),
			msg: 'sm.and',
			vars: { mask, sub: next },
			args: { next },
		};
	}
	yield {
		state: { width, rows: [maskRow], strip: { values: [...found], subs: found.map((v) => toBinary(v, width)), marks: Object.fromEntries(found.map((_, k) => [k, 'done' as Mark])) } },
		line: line('if (sub == 0) break;'),
		msg: 'sm.stop',
		vars: { mask, count: found.length },
		args: { mask, count: found.length, pc: popcount(mask) },
	};
}

/* ------------------------------------------------------------------ Fenwick lowbit walk */

export const lowbitMessages: Messages = {
	en: {
		'lb.start': 'sum_prefix({idx}): walk down from idx = {idx} = {bin}. Each step removes the lowest set bit.',
		'lb.neg': '−idx is the two\'s complement (flip all bits, add 1). idx & −idx keeps only the lowest 1: lowbit = {low}. bit[{idx}] covers ({from}, {idx}].',
		'lb.next': 'idx −= {low}: {idx} → {next}. The lowest 1 is gone; {left} set bit(s) remain.',
		'lb.done': 'idx = 0: stop. The loop ran popcount({start}) = {pc} times and added bit[{path}].',
		'up.start': 'add({idx}, δ): walk up from idx = {idx} = {bin} to n = {n}. Each step adds the lowest set bit.',
		'up.neg': 'idx & −idx = {low}: bit[{idx}] covers ({from}, {idx}], so it receives δ.',
		'up.next': 'idx += {low}: {idx} → {next}. The carry moves the lowest 1 left.',
		'up.done': 'idx = {idx} > n = {n}: stop. Updated bit[{path}].',
	},
	vi: {
		'lb.start': 'sum_prefix({idx}): đi xuống từ idx = {idx} = {bin}. Mỗi bước xóa bit 1 thấp nhất.',
		'lb.neg': '−idx là bù hai (đảo mọi bit rồi cộng 1). idx & −idx chỉ giữ bit 1 thấp nhất: lowbit = {low}. bit[{idx}] phụ trách ({from}, {idx}].',
		'lb.next': 'idx −= {low}: {idx} → {next}. Bit 1 thấp nhất đã mất; còn {left} bit bật.',
		'lb.done': 'idx = 0: dừng. Vòng lặp chạy popcount({start}) = {pc} lần và cộng bit[{path}].',
		'up.start': 'add({idx}, δ): đi lên từ idx = {idx} = {bin} tới n = {n}. Mỗi bước cộng thêm bit 1 thấp nhất.',
		'up.neg': 'idx & −idx = {low}: bit[{idx}] phụ trách ({from}, {idx}], nên nó nhận δ.',
		'up.next': 'idx += {low}: {idx} → {next}. Phép nhớ đẩy bit 1 thấp nhất sang trái.',
		'up.done': 'idx = {idx} > n = {n}: dừng. Đã cập nhật bit[{path}].',
	},
};

export function* lowbitWalk(start: number, width: number, code: string, mode: 'query' | 'update' = 'query', n = 2 ** width - 1): Generator<Step<BitsState>> {
	const line = lineFinder(code);
	const up = mode === 'update';
	const p = up ? 'up' : 'lb';
	const loop = line(up ? 'for (; idx <= n; idx += idx & -idx)' : 'for (; idx > 0; idx -= idx & -idx)');
	const body = line(up ? 'bit[idx] += delta;' : 'result += bit[idx];');
	const path: number[] = [];
	const strip = () => ({
		title: 'bit[idx]',
		values: path.map((v) => v),
		subs: path.map((v) => `(${v - lowbit(v)},${v}]`),
		marks: path.length ? { [path.length - 1]: 'active' as Mark } : {},
	});
	let idx = start;
	yield {
		state: { width, rows: [{ label: 'idx', value: idx, mark: 'active' }], strip: strip() },
		line: loop,
		msg: `${p}.start`,
		vars: { idx },
		args: { idx, bin: toBinary(idx, width), n },
	};
	while (up ? idx <= n : idx > 0) {
		const low = lowbit(idx);
		path.push(idx);
		const lowMark: Record<number, Mark> = { [Math.log2(low)]: 'active' };
		yield {
			state: {
				width,
				rows: [
					{ label: 'idx', value: idx, bitMarks: lowMark },
					{ label: '−idx', value: -idx, note: -idx, bitMarks: lowMark },
					{ label: 'idx & −idx', value: low, result: true, bitMarks: lowMark, mark: 'active' },
				],
				strip: strip(),
			},
			line: body,
			msg: `${p}.neg`,
			vars: { idx, 'idx & -idx': low },
			args: { idx, low, from: idx - low },
		};
		const next = up ? idx + low : idx - low;
		yield {
			state: {
				width,
				rows: [
					{ label: 'idx', value: idx },
					{ label: up ? '+ lowbit' : '− lowbit', value: low, setMark: 'active' },
					{ label: 'idx', value: next, result: true, note: next, bitMarks: changed(idx, next, width), mark: 'active' },
				],
				strip: strip(),
			},
			line: loop,
			msg: `${p}.next`,
			vars: { idx: next },
			args: { idx, low, next, left: popcount(next) },
		};
		idx = next;
	}
	yield {
		state: { width, rows: [{ label: 'idx', value: idx, note: idx }], strip: { ...strip(), marks: Object.fromEntries(path.map((_, k) => [k, 'done' as Mark])) } },
		line: line(up ? 'void add(' : 'return result;'),
		msg: `${p}.done`,
		vars: { idx, steps: path.length },
		args: { idx, n, start, pc: popcount(start), path: path.join('], bit[') },
	};
}

/* ------------------------------------------------------------------ SOS DP (sum over subsets) */

export const SOS_EXAMPLE = [3, 1, 4, 1, 5, 9, 2, 6];

export const sosMessages: Messages = {
	en: {
		'sos.start': 'f[mask] starts as the value of mask alone. After the layer for bit b, f[mask] sums all submasks that differ from mask only in bits ≤ b.',
		'sos.layer': 'Layer bit = {bit}: every mask with bit {bit} set will add the mask without that bit.',
		'sos.add': 'mask {mask} = {bin} has bit {bit}: f[{mask}] += f[{from}] ({old} + {add} = {val}).',
		'sos.layerDone': 'Layer {bit} done: each f[mask] now covers submasks that differ from it only in bits ≤ {bit}.',
		'sos.done': 'All {n} layers done: f[mask] = sum of a[sub] over every submask sub of mask. Check: f[{full}] = {total} = sum of all values.',
	},
	vi: {
		'sos.start': 'Ban đầu f[mask] chỉ là giá trị của chính mask. Sau tầng của bit b, f[mask] là tổng các submask chỉ khác mask ở các bit ≤ b.',
		'sos.layer': 'Tầng bit = {bit}: mọi mask có bit {bit} bật sẽ cộng thêm mask bỏ bit đó.',
		'sos.add': 'mask {mask} = {bin} có bit {bit}: f[{mask}] += f[{from}] ({old} + {add} = {val}).',
		'sos.layerDone': 'Xong tầng {bit}: mỗi f[mask] giờ đã gồm các submask chỉ khác nó ở các bit ≤ {bit}.',
		'sos.done': 'Xong cả {n} tầng: f[mask] = tổng a[sub] trên mọi submask sub của mask. Kiểm tra: f[{full}] = {total} = tổng mọi giá trị.',
	},
};

export function* sos(values: number[], bits: number, code: string): Generator<Step<BitsState>> {
	const line = lineFinder(code);
	const size = 1 << bits;
	const f = values.slice(0, size);
	const rows = (active: number | null, read: number | null, changedMask: number | null): BitRow[] =>
		f.map((v, mask) => ({
			label: `${mask}`,
			value: mask,
			note: '',
			mark: mask === active ? 'active' : mask === read ? 'visited' : undefined,
			setMark: mask === active || mask === read ? undefined : null,
			cells: [v],
			cellMarks: [mask === active ? 'active' : mask === read ? 'visited' : mask === changedMask ? 'done' : undefined],
		}));
	const base = { width: bits, cellHeaders: ['f'], weights: false };
	yield { state: { ...base, rows: rows(null, null, null) }, line: line('void subset_zeta_transform('), msg: 'sos.start', vars: { bits } };
	for (let bit = 0; bit < bits; bit++) {
		yield { state: { ...base, rows: rows(null, null, null), colMarks: { [bit]: 'range' } }, line: line('for (int bit = 0; bit < bits; ++bit)'), msg: 'sos.layer', vars: { bit }, args: { bit } };
		for (let mask = 0; mask < size; mask++) {
			if (!(mask & (1 << bit))) continue;
			const from = mask ^ (1 << bit);
			const old = f[mask];
			f[mask] += f[from];
			yield {
				state: { ...base, rows: rows(mask, from, null), colMarks: { [bit]: 'range' } },
				line: line('f[mask] += f[mask ^ (1 << bit)];'),
				msg: 'sos.add',
				vars: { bit, mask, 'mask ^ (1 << bit)': from, 'f[mask]': f[mask] },
				args: { bit, mask, bin: toBinary(mask, bits), from, old, add: f[from], val: f[mask] },
			};
		}
		yield { state: { ...base, rows: rows(null, null, null), colMarks: { [bit]: 'range' } }, line: line('for (int bit = 0; bit < bits; ++bit)'), msg: 'sos.layerDone', vars: { bit }, args: { bit } };
	}
	const full = size - 1;
	yield {
		state: { ...base, rows: rows(null, null, full).map((r) => ({ ...r, cellMarks: ['done'] })) },
		line: line('void subset_zeta_transform('),
		msg: 'sos.done',
		vars: { bits },
		args: { n: bits, full, total: f[full] },
	};
}

/** Brute-force SOS for tests. */
export function sosBrute(values: number[], bits: number): number[] {
	const size = 1 << bits;
	return Array.from({ length: size }, (_, mask) => {
		let s = 0;
		for (let sub = 0; sub < size; sub++) if ((sub & mask) === sub) s += values[sub];
		return s;
	});
}
