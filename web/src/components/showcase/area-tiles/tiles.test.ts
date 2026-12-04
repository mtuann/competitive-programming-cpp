import { describe, expect, test } from 'vitest';
import levels from '../../../lib/levels.json';
import { decodeTracks, encodeTracks, styleAt, valueAt } from './track';
import { AREA_TONES } from '../../../lib/area-colors';
import { AREA_LABEL, HAS_MOTIF, loopGap, renderTile } from './tiles';

describe('tracks', () => {
	test('valueAt holds outside the keys and eases between them', () => {
		const k = [
			[0.2, 0],
			[0.4, 10],
		] as const;
		expect(valueAt(k, 0)).toBe(0);
		expect(valueAt(k, 1)).toBe(10);
		expect(valueAt(k, 0.3)).toBeCloseTo(5);
		expect(valueAt(k, 0.25)).toBeLessThan(2.5);
	});
	test('encode/decode round trip', () => {
		const tr = { o: [[0, 0], [0.125, 1]] as const, x: [[0.5, -3.25]] as const };
		expect(decodeTracks(encodeTracks(tr))).toEqual({ o: [[0, 0], [0.125, 1]], x: [[0.5, -3.25]] });
	});
	test('styleAt builds transform and clamps opacity', () => {
		expect(styleAt({ o: [[0, 2]], x: [[0, 4]], s: [[0, 1.5]] }, 0)).toEqual({ opacity: '1', transform: 'translate(4px,0px) scale(1.5)' });
	});
});

describe('tiles', () => {
	test('every area in levels.json has its own motif, color and label', () => {
		for (const area of levels.areaOrder) {
			expect(HAS_MOTIF(area)).toBe(true);
			expect(AREA_TONES[area]).toBeDefined();
			expect(AREA_LABEL[area]?.en).toBeTruthy();
			expect(AREA_LABEL[area]?.vi).toBeTruthy();
		}
	});
	test.each([...levels.areaOrder, 'some-new-area'])('%s: sorted keys, seamless loop, still inside the loop', (area) => {
		const m = renderTile(area);
		expect(m.body.length).toBeGreaterThan(200);
		expect(m.still).toBeGreaterThan(0);
		expect(m.still).toBeLessThan(0.88);
		for (const tr of m.tracks) {
			for (const keys of Object.values(tr)) {
				expect(keys!.length).toBeGreaterThan(0);
				for (let i = 1; i < keys!.length; i++) expect(keys![i]![0]).toBeGreaterThanOrEqual(keys![i - 1]![0] - 1e-9);
				for (const [t, v] of keys!) {
					expect(Number.isFinite(t) && Number.isFinite(v)).toBe(true);
					expect(t).toBeGreaterThanOrEqual(0);
					expect(t).toBeLessThanOrEqual(1);
				}
			}
			expect(loopGap(tr)).toBeLessThan(1e-6);
		}
		expect(m.body).not.toMatch(/NaN|undefined|Infinity/);
	});
});
