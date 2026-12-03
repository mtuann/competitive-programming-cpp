import { describe, expect, it } from 'vitest';
import { ARROW_KEYS, arcPath, arrowId, arrowUrl } from './arrows';

describe('kit arrows', () => {
	it('marker ids are per drawing and per mark', () => {
		expect(arrowId('s1', 'done', 'cpv-strip')).toBe('cpv-strip-s1-done');
		expect(arrowId('s1', undefined)).toBe('cpv-head-s1-none');
		expect(arrowUrl('s1', 'bad')).toBe('url(#cpv-head-s1-bad)');
		expect(ARROW_KEYS).toContain('none');
		expect(ARROW_KEYS).toContain('active');
	});

	it('arc rises `lift` above the base and stops `head` short of the target', () => {
		const a = arcPath(10, 110, 50, 20, 10, 3);
		expect(a.lx).toBe(60);
		expect(a.ly).toBe(50 - 20 - 3);
		const m = a.d.match(/^M10 50 Q60 10 ([\d.]+) ([\d.]+)$/);
		expect(m).toBeTruthy();
		const [ex, ey] = [Number(m![1]), Number(m![2])];
		expect(Math.hypot(110 - ex, 50 - ey)).toBeCloseTo(10, 6);
	});

	it('a zero-length arc does not divide by zero', () => {
		expect(arcPath(5, 5, 0, 0).d).not.toMatch(/NaN/);
	});
});
