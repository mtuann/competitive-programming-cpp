/**
 * Static figures and printed numbers of the Karatsuba page (EN and VI import the same functions).
 * Step figures are steps of karaSteps (kara_rec's lines, cutoff 1) on 1234 · 5678, picked by message and role;
 * the overview is the 2 × 2 table of half products; scaleRows feeds How Far It Scales.
 * karatsuba.test.ts asserts every number the page prints.
 */
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import type { RecursionTreeState } from '../engines/recursion-tree/recursion-tree';
import { EXAMPLE, karaSteps, padding } from './karatsuba';

export const steps = (): Step<RecursionTreeState>[] => collect(karaSteps(EXAMPLE.a, EXAMPLE.b));

export function stepIndex(S: Step<RecursionTreeState>[] = steps()) {
	const find = (msg: string, role: string, depth: number) => S.findIndex((s) => s.msg === msg && s.args?.role === role && s.args?.depth === depth);
	return {
		split: find('k.split', 'root', 0),
		z0done: find('k.combine', 'z0', 1),
		sums: S.findIndex((s) => s.msg.startsWith('k.sums') && s.args?.role === 'root'),
		middone: find('k.combine', 'mid', 1),
		z1: find('k.z1', 'root', 0),
		end: S.length - 1,
	};
}

/** Overview: the four half products of 1234 · 5678; Karatsuba computes the diagonal and only the sum of the other two. */
export function overview(lang: Lang) {
	const rows = [
		[34 * 78, 34 * 56],
		[12 * 78, 12 * 56],
	];
	const marks: Record<string, Mark> = { '0,0': 'done', '1,1': 'done', '0,1': 'candidate', '1,0': 'candidate' };
	const caption = {
		en: 'Split 1234 = 12·100 + 34 and 5678 = 56·100 + 78. Schoolbook needs all four half products. Karatsuba computes z0 = 34·78 = 2652 and z2 = 12·56 = 672 (green) and gets the sum of the two purple cells, 1904 + 936 = 2840, from one more product: (34 + 12)(78 + 56) − 2652 − 672 = 6164 − 3324 = 2840. Result: 2652 + 2840·100 + 672·10000 = 7006652.',
		vi: 'Tách 1234 = 12·100 + 34 và 5678 = 56·100 + 78. Nhân thông thường cần đủ bốn tích nửa. Karatsuba tính z0 = 34·78 = 2652 và z2 = 12·56 = 672 (xanh lá), rồi lấy tổng hai ô tím, 1904 + 936 = 2840, từ chỉ một tích nữa: (34 + 12)(78 + 56) − 2652 − 672 = 6164 − 3324 = 2840. Kết quả: 2652 + 2840·100 + 672·10000 = 7006652.',
	}[lang];
	return {
		rows,
		rowHeaders: ['a0 = 34', 'a1 = 12'],
		colHeaders: ['b0 = 78', 'b1 = 56'],
		marks,
		caption,
		legend: lang === 'en'
			? [
					{ mark: 'done' as Mark, label: 'computed directly (z0, z2)' },
					{ mark: 'candidate' as Mark, label: 'needed only as a sum (z1)' },
				]
			: [
					{ mark: 'done' as Mark, label: 'tính trực tiếp (z0, z2)' },
					{ mark: 'candidate' as Mark, label: 'chỉ cần tổng của chúng (z1)' },
				],
	};
}

/** How Far It Scales: limb products of schoolbook (n^2) and of the template with cutoff 32 (3^k · base^2). */
export function scaleRows() {
	return [1024, 4096, 16384, 65536, 500000].map((n) => {
		const { k, base } = padding(n, 32);
		return { n, k, base, school: n * n, kara: 3 ** k * base * base, calls: (3 ** (k + 1) - 1) / 2 };
	});
}

export function stepLegend(lang: Lang) {
	return lang === 'en'
		? [
				{ mark: 'active' as Mark, label: 'running call' },
				{ mark: 'visited' as Mark, label: 'waiting on the call stack' },
				{ mark: 'done' as Mark, label: 'returned (its product)' },
			]
		: [
				{ mark: 'active' as Mark, label: 'lời gọi đang chạy' },
				{ mark: 'visited' as Mark, label: 'đang chờ trên ngăn xếp lời gọi' },
				{ mark: 'done' as Mark, label: 'đã trả về (tích của nó)' },
			];
}
