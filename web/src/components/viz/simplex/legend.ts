/** Legend of the simplex tableau figures and visualizer (EN / VI). */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';

export const tableauLegend: Record<Lang, { mark: Mark; label: string }[]> = {
	en: [
		{ mark: 'range', label: 'entering column' },
		{ mark: 'active', label: 'its entry in the objective row / the new pivot' },
		{ mark: 'visited', label: 'rows in the ratio test' },
		{ mark: 'done', label: 'leaving row / the answer' },
		{ mark: 'muted', label: 'entry ≤ 0: no limit' },
		{ mark: 'bad', label: 'b < 0 / infeasible' },
	],
	vi: [
		{ mark: 'range', label: 'cột vào cơ sở' },
		{ mark: 'active', label: 'hệ số của nó ở hàng mục tiêu / phần tử trụ mới' },
		{ mark: 'visited', label: 'các hàng trong kiểm tra tỉ số' },
		{ mark: 'done', label: 'hàng rời cơ sở / đáp án' },
		{ mark: 'muted', label: 'hệ số ≤ 0: không chặn' },
		{ mark: 'bad', label: 'b < 0 / vô nghiệm' },
	],
};
