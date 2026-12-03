/** Texts and legend of the de Bruijn view, EN and VI. */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';

export const VIEW_TEXT: Record<Lang, { graph: (n: number) => string; stack: string; bits: string; seq: string; legend: { mark: Mark; label: string }[]; n: string }> = {
	en: {
		graph: (n) => `States = ${n - 1}-bit words; edge = ${n}-bit word (left = unused out-edges)`,
		stack: 'node_stack, top on the right; edge bit below',
		bits: 'cycle_bits (the cycle backwards)',
		seq: 'Answer: n − 1 zeros, then the reversed cycle_bits',
		legend: [
			{ mark: 'active', label: 'top of the stack / edge just used or recorded' },
			{ mark: 'candidate', label: 'on the stack' },
			{ mark: 'visited', label: 'edge used, bit not recorded yet' },
			{ mark: 'done', label: 'state finished / edge recorded in the cycle' },
		],
		n: 'order n',
	},
	vi: {
		graph: (n) => `Trạng thái = từ ${n - 1} bit; cạnh = từ ${n} bit (left = số cạnh ra chưa dùng)`,
		stack: 'node_stack, đỉnh bên phải; bit cạnh bên dưới',
		bits: 'cycle_bits (chu trình theo chiều ngược)',
		seq: 'Đáp án: n − 1 số 0, rồi cycle_bits đảo ngược',
		legend: [
			{ mark: 'active', label: 'đỉnh ngăn xếp / cạnh vừa dùng hoặc vừa ghi' },
			{ mark: 'candidate', label: 'đang trong ngăn xếp' },
			{ mark: 'visited', label: 'cạnh đã dùng, chưa ghi bit' },
			{ mark: 'done', label: 'trạng thái đã xong / cạnh đã ghi vào chu trình' },
		],
		n: 'bậc n',
	},
};
