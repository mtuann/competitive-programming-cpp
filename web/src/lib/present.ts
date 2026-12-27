/**
 * Pure logic of presentation mode (`?present=1`, src/components/classroom/present-mode.ts): which slide each block of
 * the page belongs to, the URL hash of a slide, and which key does what. No DOM here, so vitest can check it.
 *
 * Slides: slide 0 is the title slide (page title + everything before the first H2), then one slide per H2 and one per
 * H3. An H3 with no text between it and its H2 stays on the H2's slide; H4 and deeper never start a slide. In the URL
 * hash a slide is the id of its heading (`#why-it-works`) or, for the title slide and headings without an id,
 * `#slide-N` with N counted from 1.
 */

/** True when the query string turns presentation mode on: `present=1` (also `present` alone or `present=true`). */
export function isPresentSearch(search: string): boolean {
	const value = new URLSearchParams(search).get('present');
	return value !== null && ['', '1', 'true'].includes(value);
}

/** The URL without the `present` parameter (used when leaving presentation mode); keeps the other parameters. */
export function withoutPresent(href: string): string {
	const url = new URL(href);
	url.searchParams.delete('present');
	return url.pathname + url.search + url.hash;
}

export interface Slide {
	/** Block index of the heading that opens the slide; -1 for the title slide. */
	heading: number;
	/** Block index of the H2 the slide belongs to; -1 before the first H2. Equal to `heading` on the H2's own slide. */
	section: number;
}

/**
 * The slides of a page and the slide index of each top-level block, in document order. `levels[i]` is 2 or 3 when
 * block i is an H2 or H3 (or its heading wrapper), else 0. Blocks before the first heading go to the title slide.
 */
export function assignSlides(levels: readonly number[]): { slides: Slide[]; slideOf: number[] } {
	const slides: Slide[] = [{ heading: -1, section: -1 }];
	let section = -1;
	const slideOf = levels.map((level, i) => {
		if (level === 2) section = i;
		if (level === 2 || (level === 3 && levels[i - 1] !== 2)) slides.push({ heading: i, section });
		return slides.length - 1;
	});
	return { slides, slideOf };
}

/** Clamp a slide index into [0, count - 1]. */
export function clampSlide(index: number, count: number): number {
	if (count <= 0) return 0;
	return Math.min(Math.max(Math.trunc(index), 0), count - 1);
}

/**
 * The hash for a slide: `#<heading id>` when the slide's heading has an id, else `#slide-N` (N = index + 1).
 * `slideIds[i]` is the id of slide i's heading (`null` for the title slide).
 */
export function hashForSlide(index: number, slideIds: readonly (string | null)[]): string {
	const id = slideIds[index];
	return id ? `#${id}` : `#slide-${index + 1}`;
}

/**
 * The slide a hash points to, or undefined when it names nothing on the page. Accepts `#slide-N` (1-based), the id of
 * a slide's heading, or any other id that `slideOfId` can place (an H4 or a figure inside a slide).
 */
export function slideFromHash(
	hash: string,
	slideIds: readonly (string | null)[],
	slideOfId: (id: string) => number | undefined = () => undefined,
): number | undefined {
	let id = hash.replace(/^#/, '');
	try {
		id = decodeURIComponent(id);
	} catch {
		/* keep the raw text */
	}
	if (!id) return undefined;
	const n = /^slide-(\d+)$/.exec(id);
	if (n) return clampSlide(Number(n[1]) - 1, slideIds.length);
	const h2 = slideIds.indexOf(id);
	if (h2 >= 0) return h2;
	return slideOfId(id);
}

export type SlideAction = 'next' | 'prev' | 'first' | 'last' | 'exit';

/**
 * What a key press does in presentation mode, or null when the key is not ours. Left/Right, Home/End and Escape
 * always act. Up/Down, PageUp/PageDown and Space first scroll a slide that is taller than the screen (so a long
 * section can be read to its end, also with a presenter clicker, which sends PageUp/PageDown) and change the slide
 * only at its top or bottom: `atTop` / `atBottom` say where the slide is scrolled now.
 */
export function keyAction(key: string, shiftKey = false, atTop = true, atBottom = true): SlideAction | null {
	const action = baseAction(key, shiftKey);
	if (key === 'ArrowRight' || key === 'ArrowLeft') return action;
	if (action === 'next' && !atBottom) return null;
	if (action === 'prev' && !atTop) return null;
	return action;
}

function baseAction(key: string, shiftKey: boolean): SlideAction | null {
	switch (key) {
		case 'ArrowRight':
		case 'ArrowDown':
		case 'PageDown':
			return 'next';
		case ' ':
		case 'Spacebar':
			return shiftKey ? 'prev' : 'next';
		case 'ArrowLeft':
		case 'ArrowUp':
		case 'PageUp':
			return 'prev';
		case 'Home':
			return 'first';
		case 'End':
			return 'last';
		case 'Escape':
		case 'Esc':
			return 'exit';
		default:
			return null;
	}
}
