/**
 * Area tiles: client driver. Plays the keyframe tracks of every tile on the page while it is on screen.
 * - Does nothing under prefers-reduced-motion: the build-time still frame stays.
 * - Each tile keeps its own clock, which runs only while the tile is visible and the tab is shown;
 *   it starts at the tile's still time, so there is no jump from the first paint.
 * - `window.__areaTilesSeek(t)` freezes every tile at loop time t (used to capture the GIFs).
 */
import { decodeTracks, styleAt, type Tracks } from './track';
import { CYCLE_MS } from './tiles-constants';

interface Anim {
	el: SVGElement;
	tracks: Tracks;
	last: string;
}
interface Tile {
	root: HTMLElement;
	anims: Anim[];
	/** Loop time in ms. */
	clock: number;
	visible: boolean;
}

const tiles: Tile[] = [];
let raf = 0;
let prev = 0;
let frozen = false;

function paint(tile: Tile, t: number) {
	for (const a of tile.anims) {
		const s = styleAt(a.tracks, t);
		const key = `${s.opacity}|${s.transform}|${s.strokeDashoffset}`;
		if (key === a.last) continue;
		a.last = key;
		if (s.opacity !== undefined) a.el.style.opacity = s.opacity;
		if (s.transform !== undefined) a.el.style.transform = s.transform;
		if (s.strokeDashoffset !== undefined) a.el.style.strokeDashoffset = s.strokeDashoffset;
	}
}

function frame(now: number) {
	const dt = Math.min(100, now - prev);
	prev = now;
	let any = false;
	for (const tile of tiles) {
		if (!tile.visible) continue;
		any = true;
		tile.clock = (tile.clock + dt) % CYCLE_MS;
		paint(tile, tile.clock / CYCLE_MS);
	}
	raf = any ? requestAnimationFrame(frame) : 0;
}

function schedule() {
	if (frozen || document.hidden || raf || !tiles.some((t) => t.visible)) return;
	prev = performance.now();
	raf = requestAnimationFrame(frame);
}

function stop() {
	if (raf) cancelAnimationFrame(raf);
	raf = 0;
}

export function initAreaTiles() {
	const roots = [...document.querySelectorAll<HTMLElement>('[data-area-tile]:not([data-at-ready])')];
	if (roots.length === 0) return;
	(window as unknown as { __areaTilesSeek?: (t: number) => void }).__areaTilesSeek = (t: number) => {
		frozen = true;
		stop();
		for (const tile of tiles) paint(tile, ((t % 1) + 1) % 1);
	};
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const io = new IntersectionObserver(
		(entries) => {
			for (const e of entries) {
				const tile = tiles.find((t) => t.root === e.target);
				if (tile) tile.visible = e.isIntersecting;
			}
			if (tiles.some((t) => t.visible)) schedule();
			else stop();
		},
		{ rootMargin: '40px' },
	);
	for (const root of roots) {
		root.setAttribute('data-at-ready', '');
		const anims = [...root.querySelectorAll<SVGElement>('[data-a]')].map((el) => ({ el, tracks: decodeTracks(el.dataset.a ?? ''), last: '' }));
		tiles.push({ root, anims, clock: Number(root.dataset.still ?? 0) * CYCLE_MS, visible: false });
		io.observe(root);
	}
	document.addEventListener('visibilitychange', () => (document.hidden ? stop() : schedule()));
}
