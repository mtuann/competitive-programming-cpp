/** UI text of the array-pointers engine (the kit's labels.ts holds the Player buttons). */
import type { Lang } from '../../kit/types';

export const apLabels = {
	en: {
		figure: 'Array visualization',
		empty: 'empty',
		bottom: 'bottom',
		top: 'top',
		front: 'front',
		back: 'back',
	},
	vi: {
		figure: 'Hình minh họa mảng',
		empty: 'rỗng',
		bottom: 'đáy',
		top: 'đỉnh',
		front: 'đầu',
		back: 'cuối',
	},
} satisfies Record<Lang, Record<string, string>>;

/** Validation errors shared by array/string demos. */
export const apErrors = {
	en: {
		empty: 'Enter at least one value.',
		count: 'Too many or too few values.',
		integer: 'Use whole numbers only, separated by spaces or commas.',
		range: 'A value is out of the allowed range.',
		chars: 'Use only lowercase letters a–z.',
		length: 'The string must have 1 to 12 letters.',
		k: 'The window size k must be a whole number from 1 to n.',
	},
	vi: {
		empty: 'Bạn cần nhập ít nhất một giá trị.',
		count: 'Số lượng giá trị quá nhiều hoặc quá ít.',
		integer: 'Bạn chỉ nhập số nguyên, cách nhau bởi dấu cách hoặc dấu phẩy.',
		range: 'Có giá trị nằm ngoài khoảng cho phép.',
		chars: 'Bạn chỉ dùng chữ thường a–z.',
		length: 'Xâu phải có từ 1 đến 12 chữ cái.',
		k: 'Kích thước cửa sổ k phải là số nguyên từ 1 đến n.',
	},
} satisfies Record<Lang, Record<string, string>>;
