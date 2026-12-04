/**
 * The one area palette of the site: a color per curriculum area, in the dark and the light theme.
 *
 * Hues go around the color wheel in `levels.json` `areaOrder` (gold, orange, coral, pink, violet, indigo, blue, cyan,
 * teal, green), so neighboring areas on the map, the galaxy and the city blend into each other. Dark-theme values are
 * light pastels (at least 7.7:1 against the dark page); light-theme values are deep inks (at least 5.6:1 against white),
 * so text in the area color stays readable in both themes.
 *
 * CSS: src/styles/area-colors.css defines `--area-<slug>` for both themes (area-colors.test.ts checks it matches this
 * file). In components, use areaCss(slug): `var(--area-<slug>, ...)` with a fallback for an area added later.
 */

export type Theme = 'dark' | 'light';

/** OKLCH [lightness, chroma, hue] per theme. The light theme turns a few hues slightly (a warmer gold, for one). */
export interface AreaTone {
	dark: [number, number, number];
	light: [number, number, number];
}

export const AREA_TONES: Record<string, AreaTone> = {
	foundations: { dark: [0.84, 0.12, 85], light: [0.52, 0.11, 75] },
	'data-structures': { dark: [0.8, 0.125, 52], light: [0.52, 0.14, 48] },
	graphs: { dark: [0.76, 0.14, 18], light: [0.52, 0.17, 22] },
	dp: { dark: [0.76, 0.13, 350], light: [0.5, 0.17, 355] },
	greedy: { dark: [0.76, 0.12, 315], light: [0.48, 0.16, 318] },
	math: { dark: [0.76, 0.12, 280], light: [0.48, 0.16, 282] },
	combinatorics: { dark: [0.78, 0.11, 248], light: [0.5, 0.14, 250] },
	strings: { dark: [0.8, 0.1, 215], light: [0.5, 0.095, 218] },
	geometry: { dark: [0.82, 0.11, 180], light: [0.5, 0.09, 182] },
	advanced: { dark: [0.83, 0.12, 140], light: [0.5, 0.12, 142] },
};

/** Hue of an area; an area without a palette entry gets a hue hashed from its slug. */
export function areaHue(area: string): number {
	const tone = AREA_TONES[area];
	if (tone) return tone.dark[2];
	let h = 0;
	for (const ch of area) h = (h * 31 + ch.charCodeAt(0)) % 360;
	return h;
}

const fmt = (n: number) => String(Math.round(n * 1000) / 1000);

/** The area color in one theme, as an `oklch()` value. */
export function areaColor(area: string, theme: Theme): string {
	const tone = AREA_TONES[area];
	const [l, c, h] = tone ? tone[theme] : theme === 'dark' ? [0.78, 0.11, areaHue(area)] : [0.5, 0.13, areaHue(area)];
	return `oklch(${fmt(l)} ${fmt(c)} ${h})`;
}

/** CSS value for an area color: the site variable, with a theme-aware fallback for an area missing from the palette. */
export function areaCss(area: string): string {
	return `var(--area-${area}, light-dark(${areaColor(area, 'light')}, ${areaColor(area, 'dark')}))`;
}

/** The text of src/styles/area-colors.css. */
export function areaColorsCss(): string {
	const block = (theme: Theme) =>
		Object.keys(AREA_TONES)
			.map((a) => `\t--area-${a}: ${areaColor(a, theme)};`)
			.join('\n');
	return [
		'/* Generated from src/lib/area-colors.ts (the one area palette); area-colors.test.ts checks they match. */',
		'',
		':root {',
		block('dark'),
		'}',
		'',
		":root[data-theme='light'] {",
		block('light'),
		'}',
		'',
	].join('\n');
}
