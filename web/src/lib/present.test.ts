import { describe, expect, it } from 'vitest';
import { assignSlides, clampSlide, hashForSlide, isPresentSearch, keyAction, slideFromHash, withoutPresent } from './present';

describe('presentation mode: URL parameter', () => {
	it('turns on with present=1 (or present / present=true) only', () => {
		expect(isPresentSearch('?present=1')).toBe(true);
		expect(isPresentSearch('?teacher=1&present=1')).toBe(true);
		expect(isPresentSearch('?present')).toBe(true);
		expect(isPresentSearch('?present=true')).toBe(true);
		expect(isPresentSearch('?present=0')).toBe(false);
		expect(isPresentSearch('')).toBe(false);
		expect(isPresentSearch('?presenter=1')).toBe(false);
	});
	it('leaving drops the parameter and keeps the others', () => {
		expect(withoutPresent('https://x.org/a/b/?present=1#why')).toBe('/a/b/#why');
		expect(withoutPresent('https://x.org/a/?teacher=1&present=1')).toBe('/a/?teacher=1');
	});
});

describe('presentation mode: slides', () => {
	it('puts the blocks before the first H2 on the title slide and starts a slide at every H2 and H3', () => {
		// intro p, intro p, H2, p, H3, p, H2, p
		const { slides, slideOf } = assignSlides([0, 0, 2, 0, 3, 0, 2, 0]);
		expect(slideOf).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
		expect(slides).toEqual([
			{ heading: -1, section: -1 },
			{ heading: 2, section: 2 },
			{ heading: 4, section: 2 },
			{ heading: 6, section: 6 },
		]);
	});
	it('keeps an H3 that directly follows its H2 on the slide of the H2', () => {
		expect(assignSlides([2, 3, 0, 3, 0]).slideOf).toEqual([1, 1, 1, 2, 2]);
	});
	it('handles a page that starts with an H2 or has none', () => {
		expect(assignSlides([2, 0, 2]).slideOf).toEqual([1, 1, 2]);
		expect(assignSlides([0, 0]).slideOf).toEqual([0, 0]);
		expect(assignSlides([]).slides).toHaveLength(1);
	});
	it('clamps indices', () => {
		expect(clampSlide(-3, 5)).toBe(0);
		expect(clampSlide(9, 5)).toBe(4);
		expect(clampSlide(2.7, 5)).toBe(2);
		expect(clampSlide(3, 0)).toBe(0);
	});
});

describe('presentation mode: hash', () => {
	const ids = [null, 'at-a-glance', null, 'why-it-works'];
	it('names a slide by its H2 id, else by its 1-based number', () => {
		expect(hashForSlide(0, ids)).toBe('#slide-1');
		expect(hashForSlide(1, ids)).toBe('#at-a-glance');
		expect(hashForSlide(2, ids)).toBe('#slide-3');
		expect(hashForSlide(3, ids)).toBe('#why-it-works');
	});
	it('reads #slide-N, an H2 id, or an id inside a slide', () => {
		expect(slideFromHash('#slide-1', ids)).toBe(0);
		expect(slideFromHash('#slide-3', ids)).toBe(2);
		expect(slideFromHash('#slide-99', ids)).toBe(3);
		expect(slideFromHash('#slide-0', ids)).toBe(0);
		expect(slideFromHash('#why-it-works', ids)).toBe(3);
		expect(slideFromHash('#an-h3', ids, (id) => (id === 'an-h3' ? 1 : undefined))).toBe(1);
	});
	it('decodes non-ASCII ids (Vietnamese headings)', () => {
		const vi = [null, 'vì-sao-đúng'];
		expect(slideFromHash(`#${encodeURIComponent('vì-sao-đúng')}`, vi)).toBe(1);
		expect(hashForSlide(1, vi)).toBe('#vì-sao-đúng');
	});
	it('ignores empty and unknown hashes (e.g. a visualizer share link)', () => {
		expect(slideFromHash('', ids)).toBeUndefined();
		expect(slideFromHash('#', ids)).toBeUndefined();
		expect(slideFromHash('#btree=1,2,3~4', ids)).toBeUndefined();
		expect(slideFromHash('#%E0%A4%A', ids)).toBeUndefined();
	});
});

describe('presentation mode: keys', () => {
	it('Left/Right, Home/End and Escape always act', () => {
		expect(keyAction('ArrowRight', false, false, false)).toBe('next');
		expect(keyAction('ArrowLeft', false, false, false)).toBe('prev');
		expect(keyAction('Home')).toBe('first');
		expect(keyAction('End')).toBe('last');
		expect(keyAction('Escape')).toBe('exit');
		expect(keyAction('a')).toBeNull();
	});
	it('PageDown, Down and Space go on at the bottom of the slide and scroll before that', () => {
		for (const key of ['PageDown', 'ArrowDown', ' ']) {
			expect(keyAction(key, false, true, true)).toBe('next');
			expect(keyAction(key, false, true, false)).toBeNull();
		}
	});
	it('PageUp, Up and Shift+Space go back at the top of the slide and scroll before that', () => {
		for (const [key, shift] of [['PageUp', false], ['ArrowUp', false], [' ', true]] as const) {
			expect(keyAction(key, shift, true, false)).toBe('prev');
			expect(keyAction(key, shift, false, true)).toBeNull();
		}
	});
});
