/** Legend of the matrix-game figures and visualizer (EN / VI). */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';

export const gameLegend: Record<Lang, { mark: Mark; label: string }[]> = {
	en: [
		{ mark: 'done', label: 'expected payoff = v (tight)' },
		{ mark: 'visited', label: 'expected payoff ≠ v (slack)' },
		{ mark: 'bad', label: 'slack, so probability 0' },
	],
	vi: [
		{ mark: 'done', label: 'kỳ vọng = v (chặt)' },
		{ mark: 'visited', label: 'kỳ vọng ≠ v (còn dư)' },
		{ mark: 'bad', label: 'còn dư, nên xác suất 0' },
	],
};
