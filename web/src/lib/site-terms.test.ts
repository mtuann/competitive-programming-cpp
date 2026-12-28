import { describe, expect, it } from 'vitest';
import structure from './page-structure.json';
import terms from './site-terms.json';

// page-structure.json is read by the Python scripts too, so it keeps its own tier names.
describe('site-terms.json', () => {
	it('has the tier names of page-structure.json', () => {
		for (const lang of ['en', 'vi'] as const) expect(Object.values(terms.tiers[lang])).toEqual(structure.labels.tiers[lang]);
	});
});
