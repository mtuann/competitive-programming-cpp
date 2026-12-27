import { describe, expect, it } from 'vitest';
import { playerKey } from './player-keys';
import { shareKeyOf } from './share-scroll';
import { PHONE_SCALE, svgFit } from './fit';
import { plural } from './types';

/** A key event on an element that matches one of `tags` (itself or an ancestor). */
const on = (tags: string[], key: string, mod = {}) =>
	playerKey({
		key,
		ctrlKey: false,
		metaKey: false,
		altKey: false,
		...mod,
		target: { closest: (sel: string) => (sel.split(', ').some((s) => tags.includes(s)) ? {} : null) } as unknown as EventTarget,
	});

describe('playerKey', () => {
	it('steps from a focused button, which keeps only Space and Enter', () => {
		for (const k of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) expect(on(['button'], k), k).toBe(true);
		for (const k of [' ', 'Enter']) expect(on(['button'], k), k).toBe(false);
	});
	it('leaves every key to text fields, the slider, lists and scrolling panels', () => {
		for (const t of ['input', 'select', 'textarea', 'pre.code', '.cpv-scroll[tabindex]'])
			for (const k of ['ArrowRight', 'End', ' ']) expect(on([t], k), `${t} ${k}`).toBe(false);
	});
	it('handles all keys on the frame, but not browser shortcuts', () => {
		expect(on([], ' ')).toBe(true);
		expect(on([], 'ArrowLeft', { altKey: true })).toBe(false);
	});
});

describe('share links and sizes', () => {
	it('tells a share link from an anchor', () => {
		expect(shareKeyOf('#dijkstra=1-2%3A4~5')).toBe('dijkstra');
		expect(shareKeyOf('#broken-profile=2x3~0')).toBe('broken-profile');
		expect(shareKeyOf('#common-mistakes')).toBeNull();
		expect(shareKeyOf('#đi-sâu-hơn')).toBeNull();
	});
	it('keeps kit text at 10 px or more on a phone', () => {
		expect(12 * PHONE_SCALE).toBeGreaterThanOrEqual(10);
		expect(svgFit(480)).toBe('max-width:480px;--cpv-min:408px');
		expect(svgFit(480, 0.6)).toBe('max-width:480px;--cpv-min:408px;--cpv-min-wide:288px');
		expect(svgFit(480, 0)).toBe('max-width:480px');
	});
	it('counts in English', () => {
		expect([plural(1, 'block'), plural(2, 'block'), plural(0, 'probe')]).toEqual(['1 block', '2 blocks', '0 probes']);
	});
});
