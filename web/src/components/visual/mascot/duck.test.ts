import { describe, expect, it } from 'vitest';
import { DUCK_NAME, POSES, POSE_LABEL, isPose } from './duck';

describe('duck poses', () => {
	it('every pose has a label in both languages', () => {
		expect(Object.keys(POSE_LABEL).sort()).toEqual([...POSES].sort());
		for (const p of POSES) {
			expect(POSE_LABEL[p].en).toMatch(/Duck/);
			expect(POSE_LABEL[p].vi).toMatch(/Đức/);
		}
	});
	it('names and guards', () => {
		expect(DUCK_NAME).toEqual({ en: 'Duck', vi: 'Đức' });
		expect(isPose('ac')).toBe(true);
		expect(isPose('happy')).toBe(false);
	});
});
