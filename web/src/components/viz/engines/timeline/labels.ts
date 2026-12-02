/** UI text of the timeline engine. */
import type { Lang } from '../../kit/types';

export const tlLabels = {
	en: { figure: 'Timeline', events: 'events (processing order)', result: 'result', active: 'active set', start: 'start', end: 'end' },
	vi: { figure: 'Trục thời gian', events: 'sự kiện (thứ tự xử lý)', result: 'kết quả', active: 'tập đang mở', start: 'bắt đầu', end: 'kết thúc' },
} satisfies Record<Lang, Record<string, string>>;

/** Validation errors for interval lists ("a b, a b, ..."). */
export const tlErrors = {
	en: {
		integer: 'Use whole numbers only, as pairs "a b" separated by commas.',
		empty: 'Enter at least one interval.',
		odd: 'Enter an even count of numbers: each interval is a pair "a b".',
		count: 'Enter between 1 and 10 intervals.',
		range: 'Every endpoint must be an integer from 0 to 30.',
		order: 'Each interval needs a < b.',
		orderClosed: 'Each interval needs a ≤ b.',
	},
	vi: {
		integer: 'Bạn chỉ nhập số nguyên, theo từng cặp "a b" cách nhau bởi dấu phẩy.',
		empty: 'Bạn cần nhập ít nhất một đoạn.',
		odd: 'Số lượng số phải chẵn: mỗi đoạn là một cặp "a b".',
		count: 'Bạn cần nhập từ 1 đến 10 đoạn.',
		range: 'Mọi đầu mút phải là số nguyên từ 0 đến 30.',
		order: 'Mỗi đoạn cần a < b.',
		orderClosed: 'Mỗi đoạn cần a ≤ b.',
	},
} satisfies Record<Lang, Record<string, string>>;
