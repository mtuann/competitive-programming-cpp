/**
 * The site mascot: Đức (VI) / Duck (EN), a rubber duck, the rubber-duck-debugging companion. The Vietnamese name
 * sounds like the English word, so the pun survives in both languages. This module holds the pose list and the
 * accessible names; the drawing is DuckArt.svelte.
 */
export type Lang = 'en' | 'vi';

export const POSES = [
	'neutral',
	'hello',
	'thinking',
	'eureka',
	'confused',
	'explaining',
	'reading',
	'coding',
	'detective',
	'tle',
	'ac',
	'wa',
	'mle',
	'sleeping',
	'building',
] as const;

export type Pose = (typeof POSES)[number];

export const DUCK_NAME: Record<Lang, string> = { en: 'Duck', vi: 'Đức' };

/** Accessible description of each pose (used as the SVG title / aria-label), written per language. */
export const POSE_LABEL: Record<Pose, Record<Lang, string>> = {
	neutral: { en: 'Duck, the rubber duck, smiling', vi: 'Vịt Đức đang mỉm cười' },
	hello: { en: 'Duck waving hello', vi: 'Vịt Đức vẫy cánh chào bạn' },
	thinking: { en: 'Duck thinking, wing on chin', vi: 'Vịt Đức đang suy nghĩ, cánh chống cằm' },
	eureka: { en: 'Duck with a light bulb: eureka!', vi: 'Vịt Đức với bóng đèn sáng: nghĩ ra rồi!' },
	confused: { en: 'Duck confused, head tilted', vi: 'Vịt Đức bối rối, nghiêng đầu' },
	explaining: { en: 'Duck pointing at something to explain it', vi: 'Vịt Đức chỉ vào hình để giải thích' },
	reading: { en: 'Duck reading a book with glasses on', vi: 'Vịt Đức đeo kính đọc sách' },
	coding: { en: 'Duck typing on a laptop', vi: 'Vịt Đức đang gõ code trên laptop' },
	detective: { en: 'Duck as a detective with a magnifying glass, hunting a bug', vi: 'Vịt Đức làm thám tử, cầm kính lúp đi săn bug' },
	tle: { en: 'Duck sweating next to an hourglass: Time Limit Exceeded', vi: 'Vịt Đức toát mồ hôi cạnh đồng hồ cát: dính TLE' },
	ac: { en: 'Duck celebrating an Accepted verdict', vi: 'Vịt Đức ăn mừng vì được AC' },
	wa: { en: 'Duck facepalming at a Wrong Answer verdict', vi: 'Vịt Đức ôm mặt vì ăn WA' },
	mle: { en: 'Duck holding a balloon too big for its box: Memory Limit Exceeded', vi: 'Vịt Đức ôm quả bóng quá to so với chiếc hộp: dính MLE' },
	sleeping: { en: 'Duck asleep: nothing here yet', vi: 'Vịt Đức đang ngủ: ở đây chưa có gì' },
	building: { en: 'Duck in a hard hat: still being built', vi: 'Vịt Đức đội mũ bảo hộ: phần này đang được xây' },
};

export function isPose(p: string): p is Pose {
	return (POSES as readonly string[]).includes(p);
}
