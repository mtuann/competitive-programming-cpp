import type { Lang } from './types';

/** UI strings shared by every visualizer. */
export const playerLabels = {
	en: {
		prev: 'Previous step',
		next: 'Next step',
		play: 'Play',
		pause: 'Pause',
		reset: 'Back to start',
		speed: 'Speed',
		step: 'Step',
		of: 'of',
		code: 'C++',
		codeRegion: 'C++ code',
		variables: 'Variables',
		keyboardHint: 'Keys: ← → step, Space play/pause, Home/End jump',
		random: 'Random',
		example: 'Example from the text',
		apply: 'Run',
		share: 'Copy link to this step',
		copied: 'Link copied',
		input: 'Input',
		invalidInput: 'Invalid input',
		visualizer: 'Visualizer',
		roleDescription: 'algorithm visualizer',
		noScript: 'Turn on JavaScript to step through this example.',
	},
	vi: {
		prev: 'Bước trước',
		next: 'Bước sau',
		play: 'Chạy',
		pause: 'Tạm dừng',
		reset: 'Về đầu',
		speed: 'Tốc độ',
		step: 'Bước',
		of: '/',
		code: 'C++',
		codeRegion: 'Mã C++',
		variables: 'Biến',
		keyboardHint: 'Phím: ← → từng bước, Space chạy/dừng, Home/End nhảy',
		random: 'Ngẫu nhiên',
		example: 'Ví dụ trong bài',
		apply: 'Áp dụng',
		share: 'Sao chép link tới bước này',
		copied: 'Đã sao chép link',
		input: 'Dữ liệu',
		invalidInput: 'Dữ liệu không hợp lệ',
		visualizer: 'Minh họa',
		roleDescription: 'minh họa thuật toán',
		noScript: 'Bật JavaScript để xem ví dụ này từng bước.',
	},
} satisfies Record<Lang, Record<string, string>>;

export type PlayerLabels = (typeof playerLabels)['en'];

/** Texts of kit/Panels.svelte. */
export const panelLabels = {
	en: { empty: 'empty', pqHint: 'smallest key first', front: 'front', top: 'top' },
	vi: { empty: 'rỗng', pqHint: 'khóa nhỏ nhất đứng đầu', front: 'đầu', top: 'đỉnh' },
} satisfies Record<Lang, Record<string, string>>;
