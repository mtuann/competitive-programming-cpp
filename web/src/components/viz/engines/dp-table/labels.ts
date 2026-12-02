import type { Lang } from '../../kit/types';
import type { Mark } from '../../kit/marks';

/** Legend texts for the dp-table engine (override per page through the `legend` prop). */
export const dpTableLegend: Record<Lang, Partial<Record<Mark, string>>> = {
	en: {
		active: 'cell being computed',
		visited: 'cells it reads',
		done: 'chosen option / answer path',
		bad: 'option rejected',
		range: 'current row (item)',
		candidate: 'waiting',
		muted: 'not used',
	},
	vi: {
		active: 'ô đang tính',
		visited: 'các ô được đọc',
		done: 'lựa chọn tốt nhất / đường lần vết',
		bad: 'lựa chọn bị loại',
		range: 'hàng đang xét',
		candidate: 'đang chờ',
		muted: 'không dùng',
	},
};

export const dpTableText = {
	en: { table: 'DP table', empty: 'not computed yet' },
	vi: { table: 'Bảng quy hoạch động', empty: 'chưa tính' },
} satisfies Record<Lang, Record<string, string>>;
