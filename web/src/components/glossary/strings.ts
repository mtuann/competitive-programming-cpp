import type { Lang } from './glossary';

export const STRINGS = {
	en: {
		caption: 'English to Vietnamese terms used on this site, sorted by the English term.',
		colPrimary: 'English',
		colSecondary: 'Vietnamese',
		kept: 'kept in English',
		definedIn: 'Defined in:',
		jumpLabel: 'Jump to letter',
		num: '#',
		filterLabel: 'Filter terms',
		filterHint: 'Type in English or Vietnamese; accents are optional.',
		clear: 'Clear',
		shown: (n: number, total: number) =>
			n === total ? `${total} terms` : `${n} of ${total} terms match`,
		none: 'No term matches. Try fewer words or another spelling.',
		noMatchLetter: 'no matches',
	},
	vi: {
		caption: 'Thuật ngữ tiếng Việt dùng trên site và từ tiếng Anh tương ứng, xếp theo tiếng Việt.',
		colPrimary: 'Tiếng Việt',
		colSecondary: 'Tiếng Anh',
		kept: 'giữ nguyên tiếng Anh',
		definedIn: 'Định nghĩa ở:',
		jumpLabel: 'Đi tới chữ cái',
		num: '#',
		filterLabel: 'Lọc thuật ngữ',
		filterHint: 'Gõ tiếng Việt hoặc tiếng Anh; có dấu hay không dấu đều được.',
		clear: 'Xóa',
		shown: (n: number, total: number) =>
			n === total ? `${total} thuật ngữ` : `${n} trên ${total} thuật ngữ khớp`,
		none: 'Không có thuật ngữ nào khớp. Bạn thử bớt từ hoặc viết cách khác.',
		noMatchLetter: 'không có kết quả',
	},
} satisfies Record<Lang, Record<string, unknown>>;
