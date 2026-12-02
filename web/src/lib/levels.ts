/**
 * Curriculum level definitions (data in levels.json, shared with scripts/lint_topics.py).
 * Level 0 ≈ USACO Bronze / CF ≤ 1200, 1 ≈ Silver / 1200–1600, 2 ≈ Gold / 1600–2000,
 * 3 ≈ Platinum / 2000–2400, 4 = CF 2400+ and theory off the contest track.
 */
import data from './levels.json';

export type LevelLang = 'en' | 'vi';

export interface LevelDef {
	level: number;
	en: LevelText;
	vi: LevelText;
}

export interface LevelText {
	name: string;
	/** One line: what a student at this level can do. */
	summary: string;
	/** Contest reference points, e.g. "USACO Silver · Codeforces 1200–1600". */
	benchmark: string;
}

export const LEVELS: readonly LevelDef[] = data.levels;
export const MIN_LEVEL = 0;
export const MAX_LEVEL = LEVELS.length - 1;

export function levelDef(level: number): LevelDef | undefined {
	return LEVELS.find((l) => l.level === level);
}

/** Name, one-line summary and benchmark of a level in one language; a bare "Level n" for unknown levels. */
export function levelText(level: number, lang: LevelLang): LevelText {
	return levelDef(level)?.[lang] ?? { name: `Level ${level}`, summary: '', benchmark: '' };
}
