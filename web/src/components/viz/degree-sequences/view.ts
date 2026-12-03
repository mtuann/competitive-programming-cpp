/** Texts and legend of the Havel-Hakimi view, EN and VI. */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';

export const VIEW_TEXT: Record<Lang, { graph: string; pq: string; req: string; legend: { mark: Mark; label: string }[]; err: string; input: string }> = {
	en: {
		graph: 'Graph built so far (r = edges still needed)',
		pq: 'Priority queue: remaining degree, vertex below (largest first)',
		req: 'Requested degrees d[1..n]',
		legend: [
			{ mark: 'active', label: 'vertex taken out / newest edge' },
			{ mark: 'candidate', label: 'its partners (the largest remaining degrees)' },
			{ mark: 'done', label: 'degree reached' },
			{ mark: 'bad', label: 'stuck: not enough partners' },
		],
		err: 'Write 1 to 10 degrees, each from 0 to 9, separated by spaces.',
		input: 'degrees d1 … dn',
	},
	vi: {
		graph: 'Đồ thị đã dựng (r = số cạnh còn thiếu)',
		pq: 'Hàng đợi ưu tiên: bậc còn lại, đỉnh ở dưới (lớn nhất trước)',
		req: 'Dãy bậc yêu cầu d[1..n]',
		legend: [
			{ mark: 'active', label: 'đỉnh được lấy ra / cạnh mới nhất' },
			{ mark: 'candidate', label: 'các đỉnh nối với nó (bậc còn lại lớn nhất)' },
			{ mark: 'done', label: 'đã đủ bậc' },
			{ mark: 'bad', label: 'bế tắc: không đủ đỉnh để nối' },
		],
		err: 'Hãy viết 1 đến 10 bậc, mỗi bậc từ 0 đến 9, cách nhau bởi dấu cách.',
		input: 'các bậc d1 … dn',
	},
};
