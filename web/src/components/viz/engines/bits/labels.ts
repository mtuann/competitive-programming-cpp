import type { Lang } from '../../kit/types';
import type { Mark } from '../../kit/marks';

export const bitsLegend: Record<Lang, Partial<Record<Mark, string>>> = {
	en: {
		active: 'current bit / mask',
		visited: 'set bit (1)',
		done: 'result',
		candidate: 'bits that changed',
		bad: 'bit cleared by the mask',
		range: 'bit position in focus',
		muted: 'out of play',
	},
	vi: {
		active: 'bit / mask đang xét',
		visited: 'bit bật (1)',
		done: 'kết quả',
		candidate: 'các bit vừa đổi',
		bad: 'bit bị mask xóa',
		range: 'vị trí bit đang xét',
		muted: 'không còn xét',
	},
};

export const bitsText = {
	en: { bit: 'bit', value: 'value', table: 'Bits' },
	vi: { bit: 'bit', value: 'giá trị', table: 'Các bit' },
} satisfies Record<Lang, Record<string, string>>;
