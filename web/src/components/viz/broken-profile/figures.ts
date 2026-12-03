/**
 * Static figures of the Broken Profile page (EN and VI import the same functions).
 * Step figures are steps of brokenProfile (the template's count_domino_tilings lines) on the worked example 3 × 4;
 * the overview and the counterexample are hand-built states. broken-profile.test.ts asserts every printed number.
 */
import template from '../../../../../templates/dp/broken-profile-domino-tiling.cpp?raw';
import type { Mark } from '../kit/marks';
import { collect, type Lang, type Step } from '../kit/types';
import { brokenProfile, EXAMPLE_COLS, EXAMPLE_ROWS, extractCode, type ProfileState } from './broken-profile';

export const CODE = extractCode(template);

export const steps = (): Step<ProfileState>[] => collect(brokenProfile(EXAMPLE_ROWS, EXAMPLE_COLS, CODE));

/** Indices of the six step figures. */
export function stepIndex(S: Step<ProfileState>[] = steps()) {
	const at = (msg: string, i: number, j: number, mask?: number) =>
		S.findIndex((s) => s.msg === msg && s.state.i === i && s.state.j === j && (mask === undefined || s.state.mask === mask));
	return {
		first: at('both', 0, 0, 0b000),
		fromAbove: at('filled', 1, 0, 0b010),
		column0: at('swapColumn', 2, 0),
		blocked: at('hCovered', 1, 1, 0b101),
		merge: at('filled', 1, 1, 0b110),
		end: S.length - 1,
	};
}

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	return lang === 'en'
		? [
				{ mark: 'active', label: 'current cell (i, j)' },
				{ mark: 'visited', label: 'processed cells' },
				{ mark: 'candidate', label: 'profile cell already covered (bit 1)' },
				{ mark: 'range', label: 'profile cell free (bit 0)' },
				{ mark: 'done', label: 'domino placed / profile updated' },
				{ mark: 'bad', label: 'sticks out / not allowed' },
			]
		: [
				{ mark: 'active', label: 'ô đang xét (i, j)' },
				{ mark: 'visited', label: 'các ô đã xử lý' },
				{ mark: 'candidate', label: 'ô biên đã bị phủ (bit 1)' },
				{ mark: 'range', label: 'ô biên còn trống (bit 0)' },
				{ mark: 'done', label: 'domino vừa đặt / biên được cập nhật' },
				{ mark: 'bad', label: 'thò ra ngoài / không được phép' },
			];
}

/** Overview: a 4 × 6 board before cell (2, 3) with profile 1001: the staircase of the broken profile. */
export const OVERVIEW = { n: 4, m: 6, i: 2, j: 3, mask: 0b1001 };

export function overview(lang: Lang): { state: ProfileState; caption: string } {
	const { n, m, i, j, mask } = OVERVIEW;
	const state: ProfileState = { n, m, i, j, phase: 'cell', mask, targets: [], vBlocked: null, dp: Array(1 << n).fill(0), nxt: null, result: null };
	const caption = {
		en: `Before cell (${i}, ${j}) of a ${n} × ${m} board. Every blue cell is covered; every cell after the current one, except the purple ones, is empty. The profile is one cell per row: rows 0–${i - 1} in column ${j + 1}, rows ${i}–${n - 1} in column ${j}. Bit r tells whether that cell is already covered: here bits 0 and 3, mask 1001₂ = ${mask}.`,
		vi: `Trước ô (${i}, ${j}) của bảng ${n} × ${m}. Mọi ô xanh lam đã bị phủ; mọi ô sau ô đang xét, trừ các ô tím, đều trống. Biên gồm một ô mỗi hàng: hàng 0–${i - 1} ở cột ${j + 1}, hàng ${i}–${n - 1} ở cột ${j}. Bit r cho biết ô đó đã bị phủ chưa: ở đây là bit 0 và 3, mask 1001₂ = ${mask}.`,
	}[lang];
	return { state, caption };
}

/** Counterexample: drop the check on bit i+1. At cell (1, 1) with profile 101 the vertical domino would land on (2, 1). */
export const COUNTER = { i: 1, j: 1, mask: 0b101 };

export function counterexample(lang: Lang): { state: ProfileState; caption: string } {
	const { i, j, mask } = COUNTER;
	const state: ProfileState = {
		n: EXAMPLE_ROWS,
		m: EXAMPLE_COLS,
		i,
		j,
		phase: 'cell',
		mask,
		targets: [
			{ kind: 'H', to: mask | (1 << i) },
			{ kind: 'V', to: mask | (1 << (i + 1)), bad: true },
		],
		vBlocked: null,
		dp: Array(1 << EXAMPLE_ROWS).fill(0),
		nxt: null,
		result: null,
	};
	const caption = {
		en: `Profile 101 before cell (1, 1): bit 2 says cell (2, 1) is already covered by the horizontal domino from (2, 0). Without the check, the red vertical domino overlaps it, and mask | (1 << 2) = 101 does not even change the profile: the overlap is never detected.`,
		vi: `Biên 101 trước ô (1, 1): bit 2 nói ô (2, 1) đã bị domino nằm ngang từ (2, 0) phủ. Nếu bỏ phép kiểm tra, domino đứng màu đỏ chồng lên nó, và mask | (1 << 2) = 101 không làm biên thay đổi: phần chồng lấn không bao giờ bị phát hiện.`,
	}[lang];
	return { state, caption };
}
