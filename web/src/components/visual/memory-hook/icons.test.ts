import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOOK_ICONS } from './icons';

describe('memory hook icons', () => {
	const src = readFileSync(new URL('./MemoryHook.astro', import.meta.url), 'utf8');

	it('has no duplicates', () => {
		expect(new Set(HOOK_ICONS).size).toBe(HOOK_ICONS.length);
	});

	it.each(HOOK_ICONS)('%s has a drawing in MemoryHook.astro', (icon) => {
		expect(src).toContain(`icon === '${icon}'`);
	});

	it('draws no icon that is not listed', () => {
		const drawn = [...src.matchAll(/icon === '([a-z-]+)'/g)].map((m) => m[1]);
		expect(drawn.sort()).toEqual([...HOOK_ICONS].sort());
	});
});
