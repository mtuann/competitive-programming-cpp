/** UI text of the geometry engine. */
import type { Lang } from '../../kit/types';

export const geoLabels = {
	en: { figure: 'Plane', ccw: 'counter-clockwise (cross > 0)', cw: 'clockwise (cross < 0)', collinear: 'collinear (cross = 0)', bottom: 'bottom', top: 'top' },
	vi: { figure: 'Mặt phẳng', ccw: 'ngược chiều kim đồng hồ (cross > 0)', cw: 'cùng chiều kim đồng hồ (cross < 0)', collinear: 'thẳng hàng (cross = 0)', bottom: 'đáy', top: 'đỉnh' },
} satisfies Record<Lang, Record<string, string>>;

/** Validation errors for point lists. */
export const geoErrors = {
	en: {
		integer: 'Use whole numbers only, as pairs "x y" separated by commas.',
		empty: 'Enter at least one point.',
		odd: 'Enter an even count of numbers: each point is a pair "x y".',
		count: 'Too many or too few points.',
		range: 'Every coordinate must be an integer from -9 to 9.',
		simple: 'The polygon must be simple: no repeated vertex, edges meet only at shared corners.',
		segment: 'Each segment needs two different endpoints.',
		four: 'Enter exactly four points: a, b (first segment) then c, d (second).',
		point: 'Enter the query point as one pair "x y".',
	},
	vi: {
		integer: 'Bạn chỉ nhập số nguyên, theo từng cặp "x y" cách nhau bởi dấu phẩy.',
		empty: 'Bạn cần nhập ít nhất một điểm.',
		odd: 'Số lượng số phải chẵn: mỗi điểm là một cặp "x y".',
		count: 'Số điểm quá nhiều hoặc quá ít.',
		range: 'Mọi tọa độ phải là số nguyên từ -9 đến 9.',
		simple: 'Đa giác phải đơn: không lặp đỉnh, các cạnh chỉ gặp nhau tại đỉnh chung.',
		segment: 'Mỗi đoạn thẳng cần hai đầu mút khác nhau.',
		four: 'Bạn nhập đúng bốn điểm: a, b (đoạn thứ nhất) rồi c, d (đoạn thứ hai).',
		point: 'Bạn nhập điểm cần hỏi dưới dạng một cặp "x y".',
	},
} satisfies Record<Lang, Record<string, string>>;
