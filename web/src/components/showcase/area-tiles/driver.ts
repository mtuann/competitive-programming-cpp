/**
 * Area tiles: client driver. Plays the keyframe tracks of the tiles on the page, with bounded motion (WCAG 2.2.2):
 * - When a tile first comes into view it plays from its still time to the end of the build-up (loop time R0, the
 *   finished picture) and stops there: at most AUTO_MAX_MS, under 5 s, with no jump from the first paint.
 * - Pointing at a tile or at the card that holds it, or focusing a link in that card, replays one full loop
 *   (rewind, build-up) and stops again on the finished picture. That motion is started by the reader.
 * - Nothing moves under prefers-reduced-motion or with fun mode off (the switch also stops a tile mid-play);
 *   the clock runs only while the tile is on screen and the tab is shown.
 * - `window.__areaTilesSeek(t)` freezes every tile at loop time t (used to capture the GIFs).
 */
import { funModeActive, onFunModeChange } from '../../visual/fun-mode/fun-mode';
import { decodeTracks, styleAt, type Tracks } from './track';
import { CYCLE_MS, R0 } from './tiles-constants';

/** Longest autoplay, in ms (WCAG 2.2.2 asks for a pause control beyond 5 s). */
export const AUTO_MAX_MS = 4800;

interface Anim {
	el: SVGElement;
	tracks: Tracks;
	last: string;
}
interface Tile {
	root: HTMLElement;
	anims: Anim[];
	/** Play time in ms; the loop time is clock mod CYCLE_MS. */
	clock: number;
	/** The clock stops here. */
	end: number;
	visible: boolean;
	autoplayed: boolean;
}

const tiles: Tile[] = [];
let raf = 0;
let prev = 0;
let frozen = false;
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const allowed = () => !frozen && !reduce() && funModeActive();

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

const active = (tile: Tile) => tile.visible && tile.clock < tile.end;

function frame(now: number) {
	const dt = Math.min(100, now - prev);
	prev = now;
	let any = false;
	for (const tile of tiles) {
		if (!active(tile)) continue;
		tile.clock = Math.min(tile.clock + dt, tile.end);
		paint(tile, (tile.clock % CYCLE_MS) / CYCLE_MS);
		if (active(tile)) any = true;
	}
	raf = any ? requestAnimationFrame(frame) : 0;
}

function schedule() {
	if (!allowed() || document.hidden || raf || !tiles.some(active)) return;
	prev = performance.now();
	raf = requestAnimationFrame(frame);
}

function stop() {
	if (raf) cancelAnimationFrame(raf);
	raf = 0;
}

/** Loop time (ms) of the next finished picture at or after `clock`. */
function nextRest(clock: number): number {
	const rest = R0 * CYCLE_MS;
	const base = Math.floor(clock / CYCLE_MS) * CYCLE_MS;
	return clock <= base + rest ? base + rest : base + CYCLE_MS + rest;
}

function autoplay(tile: Tile) {
	if (tile.autoplayed || !allowed()) return;
	tile.autoplayed = true;
	tile.end = Math.min(nextRest(tile.clock), tile.clock + AUTO_MAX_MS);
}

function replay(tile: Tile) {
	if (!allowed() || tile.clock < tile.end) return;
	tile.autoplayed = true;
	// From the finished picture this is one full loop (rewind, build-up); from anywhere else, up to the next one.
	tile.end = nextRest(tile.clock + 1);
	schedule();
}

export function initAreaTiles() {
	const roots = [...document.querySelectorAll<HTMLElement>('[data-area-tile]:not([data-at-ready])')];
	if (roots.length === 0) return;
	(window as unknown as { __areaTilesSeek?: (t: number) => void }).__areaTilesSeek = (t: number) => {
		frozen = true;
		stop();
		for (const tile of tiles) paint(tile, ((t % 1) + 1) % 1);
	};
	if (reduce()) return;
	const io = new IntersectionObserver(
		(entries) => {
			for (const e of entries) {
				const tile = tiles.find((t) => t.root === e.target);
				if (!tile) continue;
				tile.visible = e.isIntersecting;
				if (tile.visible) autoplay(tile);
			}
			if (tiles.some(active)) schedule();
			else stop();
		},
		{ rootMargin: '40px' },
	);
	for (const root of roots) {
		root.setAttribute('data-at-ready', '');
		const anims = [...root.querySelectorAll<SVGElement>('[data-a]')].map((el) => ({ el, tracks: decodeTracks(el.dataset.a ?? ''), last: '' }));
		const clock = Number(root.dataset.still ?? 0) * CYCLE_MS;
		const tile: Tile = { root, anims, clock, end: clock, visible: false, autoplayed: false };
		tiles.push(tile);
		io.observe(root);
		// The link around a gallery tile, or the card (list item) that holds it, is what a reader points at or tabs into.
		const host = root.closest<HTMLElement>('a, li') ?? root;
		host.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && replay(tile));
		host.addEventListener('focusin', () => replay(tile));
	}
	document.addEventListener('visibilitychange', () => (document.hidden ? stop() : schedule()));
	onFunModeChange((on) => {
		if (on) return;
		// Fun mode off: stop where the tiles are and stay still.
		stop();
		for (const tile of tiles) tile.end = tile.clock;
	});
}
