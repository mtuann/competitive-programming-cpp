import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AREA_TONES, areaColor, areaColorsCss, areaCss } from './area-colors';
import levels from './levels.json';

describe('area palette', () => {
	it('has a color for every area of the map', () => {
		for (const area of levels.areaOrder) expect(AREA_TONES[area], area).toBeDefined();
	});

	it('matches src/styles/area-colors.css', () => {
		const css = readFileSync(new URL('../styles/area-colors.css', import.meta.url), 'utf8');
		expect(css).toBe(areaColorsCss());
	});

	it('keeps dark colors light and light colors deep (text contrast in both themes)', () => {
		for (const tone of Object.values(AREA_TONES)) {
			expect(tone.dark[0]).toBeGreaterThanOrEqual(0.74);
			expect(tone.light[0]).toBeLessThanOrEqual(0.52);
		}
	});

	it('falls back for an area added later', () => {
		expect(areaColor('new-area', 'dark')).toMatch(/^oklch\(0\.78 0\.11 \d+\)$/);
		expect(areaCss('new-area')).toMatch(/^var\(--area-new-area, light-dark\(oklch\(.+\), oklch\(.+\)\)\)$/);
	});
});
