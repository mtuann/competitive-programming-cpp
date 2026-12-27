/**
 * Client side of the Algorithm Galaxy (the picture itself is static SVG from Galaxy.astro):
 * - hover / focus a star (with a mouse: the nearest one within MOUSE_REACH, so none is covered by a neighbor): light up its prerequisite chain and what it unlocks, show a tooltip;
 * - touch: the first tap selects the nearest star (within TAP_REACH px) and pins its card with an Open link; a second
 *   tap on the same star, or Open, goes there (a tap away clears it);
 * - hover / focus an area (rim label or legend): light up that area;
 * - the learning wave: one pulse per prerequisite arc, timed by distance from the center (Web Animations API);
 * - a slight 3D tilt and star-dust parallax under a fine pointer.
 * Motion is bounded (WCAG 2.2.2): the wave plays once when the galaxy first comes into view and stops after
 * STOP_MS (under 5 s), with the star twinkle; the Play / Pause button below the picture replays or stops it.
 * No motion under prefers-reduced-motion or with fun mode off; paused off-screen or in a hidden tab.
 */
import { funModeActive, onFunModeChange } from '../../visual/fun-mode/fun-mode';
import { ancestors, nearestPoint, pulseWindow, WAVE_END, WAVE_START } from './galaxy-layout';

/** Length of one learning-wave loop. Every looping animation's period divides it (the README GIF relies on that). */
export const WAVE_MS = 6000;
/**
 * The wave stops here. Everything moving is done by then: pulses end by WAVE_END + 0.08, the front fades out by
 * WAVE_END + 0.08 and a star's flare ends 0.09 after the wave reaches it (at WAVE_END at the latest).
 */
export const STOP_MS = Math.round((WAVE_END + 0.1) * WAVE_MS);

/** How far from a tap (CSS px) a star still counts as tapped: the dots are 5-16 px, a fingertip about 40. */
const TAP_REACH = 24;
/** The same for a mouse pointer. */
const MOUSE_REACH = 10;

const ids = (s?: string) => (s ? s.split(' ') : []);

export function initGalaxies() {
	for (const root of document.querySelectorAll<HTMLElement>('[data-galaxy]:not([data-ready])')) init(root);
}

function init(root: HTMLElement) {
	root.dataset.ready = '';
	const stage = root.querySelector<HTMLElement>('.g-stage')!;
	const tilt = root.querySelector<HTMLElement>('.g-tilt')!;
	const tip = root.querySelector<HTMLElement>('.g-tip')!;
	const playBtn = root.querySelector<HTMLButtonElement>('.g-play');
	const pulses = root.querySelector<SVGGElement>('.g-pulses')!;
	const stars = [...root.querySelectorAll<SVGAElement>('.g-star')];
	const edges = [...root.querySelectorAll<SVGPathElement>('.g-edge')];
	const areas = [...root.querySelectorAll<Element>('.g-area, .g-legend a')];
	const byId = new Map(stars.map((s) => [s.dataset.i!, s]));
	const pre = (id: string) => ids(byId.get(id)?.dataset.pre);
	const dep = (id: string) => ids(byId.get(id)?.dataset.dep);
	const levels = JSON.parse(root.dataset.tLevels ?? '{}') as Record<string, string>;
	const areaNames = JSON.parse(root.dataset.tAreas ?? '{}') as Record<string, string>;
	const count = (n: number, one?: string, many?: string) => (n === 1 ? one : many)?.replace('99999', String(n)) ?? '';
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
	const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

	// ---- highlight ----
	const lit: Element[] = [];
	let described: Element | undefined;
	const openLink = tip.querySelector<HTMLAnchorElement>('.g-tip-open');
	/** The star picked by a tap; its card stays open until another tap. */
	let pinned: SVGAElement | null = null;
	const clear = () => {
		pinned = null;
		tip.classList.remove('is-pinned');
		described?.removeAttribute('aria-describedby');
		described = undefined;
		for (const el of lit) el.classList.remove('is-on', 'is-self', 'is-near');
		lit.length = 0;
		delete root.dataset.focus;
		delete root.dataset.areaFocus;
		tip.hidden = true;
	};
	const on = (el: Element | undefined, cls = 'is-on') => {
		if (!el) return;
		el.classList.add(cls);
		lit.push(el);
	};

	const showStar = (star: SVGAElement, withTip: boolean) => {
		clear();
		const id = star.dataset.i!;
		const up = ancestors(id, pre);
		const down = ancestors(id, dep);
		root.dataset.focus = '';
		on(star);
		on(star, 'is-self');
		for (const x of [...up, ...down]) on(byId.get(x));
		for (const e of edges) {
			const f = e.dataset.f!;
			const t = e.dataset.t!;
			if ((up.has(f) && (t === id || up.has(t))) || ((f === id || down.has(f)) && down.has(t))) on(e);
		}
		if (withTip) placeTip(star);
	};

	const placeTip = (star: SVGAElement) => {
		const level = star.dataset.level!;
		const n = ids(star.dataset.pre).length;
		const m = ids(star.dataset.dep).length;
		tip.dataset.a = star.dataset.a;
		tip.querySelector('.g-tip-title')!.textContent = star.getAttribute('aria-label')!.split(' · ')[0];
		tip.querySelector('.g-tip-meta')!.textContent = `${root.dataset.tLevel} ${level} · ${levels[level] ?? ''} · ${areaNames[star.dataset.area!] ?? ''}`;
		tip.querySelector('.g-tip-links')!.textContent = [n ? count(n, root.dataset.tNeeds1, root.dataset.tNeeds) : root.dataset.tStart, m ? count(m, root.dataset.tUnlocks1, root.dataset.tUnlocks) : '']
			.filter(Boolean)
			.join(' · ');
		tip.hidden = false;
		if (tip.id) {
			star.setAttribute('aria-describedby', tip.id);
			described = star;
		}
		const box = stage.getBoundingClientRect();
		const dot = star.querySelector('.g-core')!.getBoundingClientRect();
		const cx = dot.left + dot.width / 2 - box.left;
		const top = dot.top - box.top;
		const w = tip.offsetWidth;
		const h = tip.offsetHeight;
		const x = Math.min(Math.max(cx - w / 2, 4), box.width - w - 4);
		const y = top - h - 12 < 0 ? dot.bottom - box.top + 12 : top - h - 12;
		tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
	};

	const showArea = (area: string) => {
		clear();
		root.dataset.areaFocus = '';
		for (const s of stars) if (s.dataset.area === area) on(s);
		for (const a of areas) if ((a as HTMLElement).dataset.area === area) on(a);
		for (const e of edges) {
			const f = byId.get(e.dataset.f!)?.dataset.area;
			const t = byId.get(e.dataset.t!)?.dataset.area;
			if (f === area || t === area) {
				on(e);
				// The other end of an arc that leaves the area stays half visible, so the arc does not dangle.
				if (f !== t) on(byId.get(f === area ? e.dataset.t! : e.dataset.f!), 'is-near');
			}
		}
	};

	/** pointerType of the last press, set before focus and click ('' after a click, or for keyboard). */
	let lastPointer = '';
	const starOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<SVGAElement>('.g-star') : null);
	const areaOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('.g-area, .g-legend a') : null);
	let timer: ReturnType<typeof setTimeout> | undefined;
	/** The star under (or next to) the mouse pointer. */
	let hovered: SVGAElement | undefined;
	const settle = () => {
		clearTimeout(timer);
		timer = setTimeout(() => {
			if (pinned) return pin(pinned); // a tap selection outlives blur and pointerout
			const f = document.activeElement;
			if (f instanceof SVGAElement && f.classList.contains('g-star') && root.contains(f)) showStar(f, true);
			else if (f && areaOf(f) && root.contains(f)) showArea(areaOf(f)!.dataset.area!);
			else clear();
		}, 80);
	};

	root.addEventListener('pointerover', (e) => {
		if (e.pointerType === 'touch') return; // taps: see below
		const a = areaOf(e.target);
		if (a && !hovered) {
			clearTimeout(timer);
			showArea(a.dataset.area!);
		}
	});
	root.addEventListener('pointerout', (e) => {
		if (areaOf(e.target) && !hovered && !areaOf(e.relatedTarget)) settle();
	});
	/** The star nearest to a point of the screen. */
	const starNear = (x: number, y: number, reach: number): SVGAElement | undefined => {
		const centers = stars.map((s) => {
			const r = s.querySelector('.g-core')!.getBoundingClientRect();
			return [r.left + r.width / 2, r.top + r.height / 2] as const;
		});
		return stars[nearestPoint(centers, x, y, reach)];
	};
	const setHovered = (star: SVGAElement | undefined) => {
		if (star === hovered) return;
		hovered = star;
		stage.style.cursor = star ? 'pointer' : '';
		if (star) {
			clearTimeout(timer);
			showStar(star, true);
		} else settle();
	};
	let moveFrame = 0;
	stage.addEventListener('pointermove', (e) => {
		if (e.pointerType === 'touch' || moveFrame) return;
		moveFrame = requestAnimationFrame(() => {
			moveFrame = 0;
			setHovered(starNear(e.clientX, e.clientY, MOUSE_REACH));
		});
	});
	stage.addEventListener('pointerleave', () => {
		cancelAnimationFrame(moveFrame);
		moveFrame = 0;
		setHovered(undefined);
	});
	root.addEventListener('focusin', (e) => {
		if (lastPointer === 'touch') return; // a tap focuses the star too; the click handler below decides
		const s = starOf(e.target);
		const a = areaOf(e.target);
		clearTimeout(timer);
		if (s) showStar(s, true);
		else if (a) showArea(a.dataset.area!);
	});
	root.addEventListener('focusout', (e) => {
		if (!starOf(e.relatedTarget) && !areaOf(e.relatedTarget)) settle();
	});
	// ---- touch: tap to select, tap again to open ----
	const hoverNone = window.matchMedia('(hover: none)');
	root.addEventListener('pointerdown', (e) => (lastPointer = e.pointerType), { capture: true });
	const pin = (star: SVGAElement) => {
		clearTimeout(timer);
		showStar(star, true);
		pinned = star;
		const href = star.getAttribute('href');
		if (openLink && href) {
			openLink.href = href;
			const lang = star.getAttribute('hreflang');
			if (lang) openLink.hreflang = lang;
			else openLink.removeAttribute('hreflang');
		}
		tip.classList.add('is-pinned');
		placeTip(star); // again: the Open link made the card taller
	};
	stage.addEventListener('click', (e) => {
		// Keyboard (detail 0) and the card itself keep their normal behavior.
		const touch = lastPointer === 'touch' || (lastPointer !== 'mouse' && hoverNone.matches);
		lastPointer = '';
		if (e.detail === 0 || (e.target instanceof Element && e.target.closest('.g-tip'))) return;
		if (!touch) {
			// Mouse: the star whose card shows opens, also when the click landed beside it or on a neighbor.
			const near = starNear(e.clientX, e.clientY, MOUSE_REACH);
			if (!near || near === starOf(e.target)) return;
			e.preventDefault();
			const { ctrlKey, metaKey, shiftKey, altKey } = e;
			near.dispatchEvent(new MouseEvent('click', { ctrlKey, metaKey, shiftKey, altKey, cancelable: true, view: window }));
			return;
		}
		const star = starNear(e.clientX, e.clientY, TAP_REACH);
		if (!star) {
			if (pinned) {
				e.preventDefault();
				clear();
			}
			return; // e.g. an area label: opens as before
		}
		e.preventDefault();
		if (star === pinned) location.assign(star.getAttribute('href')!);
		else pin(star);
	});
	document.addEventListener('click', (e) => {
		if (pinned && !(e.target instanceof Node && root.contains(e.target))) clear();
	});

	root.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			clear();
			(document.activeElement as HTMLElement | null)?.blur();
		}
	});

	// ---- learning wave (one pass, then still) ----
	const waves: Animation[] = [];
	const buildWave = () => {
		if (waves.length || typeof Element.prototype.animate !== 'function') return;
		const frag = document.createDocumentFragment();
		for (const e of edges) {
			const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
			p.setAttribute('d', e.getAttribute('d')!);
			p.dataset.a = e.dataset.a;
			// A comet of fixed length, whatever the arc length.
			const len = e.getTotalLength();
			const dash = Math.min(9, len * 0.4);
			p.style.strokeDasharray = `${dash} ${len + dash + 4}`;
			frag.append(p);
			const { t0, t1 } = pulseWindow(Number(byId.get(e.dataset.f!)?.dataset.wave ?? 0.04), Number(byId.get(e.dataset.t!)?.dataset.wave ?? 0.04));
			const span = t1 - t0;
			waves.push(
				p.animate(
					[
						{ offset: 0, strokeDashoffset: dash, opacity: 0 },
						{ offset: t0, strokeDashoffset: dash, opacity: 0 },
						{ offset: t0 + span * 0.15, opacity: 0.9 },
						{ offset: t0 + span * 0.7, opacity: 0.9 },
						{ offset: t1, strokeDashoffset: -len, opacity: 0 },
						{ offset: 1, strokeDashoffset: -len, opacity: 0 },
					],
					{ duration: WAVE_MS, easing: 'linear' },
				),
			);
		}
		pulses.append(frag);
		// The wave front: a faint ring that expands from the core to the rim with the pulses.
		const front = root.querySelector<SVGCircleElement>('.g-front');
		// The ring's brightest band (97% of its radius) meets the outermost star at WAVE_END.
		const frontEnd = Number(front?.dataset.reach ?? 1);
		if (front)
			waves.push(
				front.animate(
					[
						{ offset: 0, transform: 'scale(0.001)', opacity: 0 },
						{ offset: WAVE_START, transform: 'scale(0.001)', opacity: 0 },
						{ offset: WAVE_START + 0.06, opacity: 1 },
						{ offset: WAVE_END, transform: `scale(${frontEnd})`, opacity: 0.75 },
						{ offset: WAVE_END + 0.08, transform: `scale(${frontEnd * 1.08})`, opacity: 0 },
						{ offset: 1, transform: `scale(${frontEnd * 1.08})`, opacity: 0 },
					],
					{ duration: WAVE_MS, easing: 'linear' },
				),
			);
		// Each star flares softly when the wave reaches it, then sends its own pulses outward.
		for (const s of stars) {
			const w = Number(s.dataset.wave);
			const core = s.querySelector('.g-core')!;
			waves.push(
				core.animate(
					[
						{ offset: 0, transform: 'scale(1)' },
						{ offset: Math.max(w - 0.03, 0.001), transform: 'scale(1)' },
						{ offset: w, transform: 'scale(1.45)' },
						{ offset: Math.min(w + 0.09, 0.999), transform: 'scale(1)' },
						{ offset: 1, transform: 'scale(1)' },
					],
					{ duration: WAVE_MS },
				),
			);
		}
	};
	const dropWave = () => {
		for (const a of waves) a.cancel();
		waves.length = 0;
		pulses.replaceChildren();
	};

	// `playing`: a wave pass is under way (it may be paused while off-screen). The twinkle runs only while
	// `data-still` is absent; the attribute is in the server HTML, so without JS nothing moves.
	let visible = false;
	let playing = false;
	let autoplayed = false;
	let stopTimer: ReturnType<typeof setTimeout> | undefined;
	const allowed = () => !reduce.matches && funModeActive();
	const label = () => {
		if (!playBtn) return;
		playBtn.hidden = !allowed();
		playBtn.textContent = (playing ? root.dataset.tPause : root.dataset.tPlay) ?? '';
		playBtn.dataset.state = playing ? 'playing' : 'still';
	};
	const sync = () => {
		const run = playing && visible && !document.hidden && allowed();
		if (run) delete root.dataset.still;
		else root.dataset.still = '';
		for (const a of waves) {
			if (run) a.play();
			else a.pause();
		}
		clearTimeout(stopTimer);
		if (run) stopTimer = setTimeout(checkEnd, Math.max(0, STOP_MS - Number(waves[0]?.currentTime ?? 0)));
	};
	const stop = () => {
		playing = false;
		clearTimeout(stopTimer);
		dropWave();
		sync();
		label();
	};
	const start = () => {
		if (!allowed()) return;
		dropWave();
		buildWave();
		playing = waves.length > 0;
		sync();
		label();
	};
	// Stop once the pass reaches STOP_MS. (A wave paused by someone else, e.g. the GIF capture script, is left alone.)
	const checkEnd = () => {
		const w = waves[0];
		if (!playing || !w || w.playState !== 'running') return;
		if (Number(w.currentTime ?? 0) >= STOP_MS - 30) stop();
		else stopTimer = setTimeout(checkEnd, STOP_MS - Number(w.currentTime ?? 0));
	};
	playBtn?.addEventListener('click', () => (playing ? stop() : start()));
	new IntersectionObserver((entries) => {
		visible = entries.some((e) => e.isIntersecting);
		if (visible && !autoplayed && allowed()) {
			autoplayed = true;
			start();
		} else sync();
	}).observe(root);
	document.addEventListener('visibilitychange', sync);
	const settleMotion = () => {
		if (!allowed()) stop();
		else label();
	};
	reduce.addEventListener('change', settleMotion);
	onFunModeChange(settleMotion);
	label();

	// ---- tilt and parallax ----
	let raf = 0;
	stage.addEventListener('pointermove', (e) => {
		if (reduce.matches || !finePointer.matches || raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			const box = stage.getBoundingClientRect();
			const dx = (e.clientX - box.left) / box.width - 0.5;
			const dy = (e.clientY - box.top) / box.height - 0.5;
			tilt.style.setProperty('--g-rx', `${(-dy * 5).toFixed(2)}deg`);
			tilt.style.setProperty('--g-ry', `${(dx * 5).toFixed(2)}deg`);
			root.style.setProperty('--g-px', `${(-dx * 14).toFixed(1)}px`);
			root.style.setProperty('--g-py', `${(-dy * 14).toFixed(1)}px`);
		});
	});
	stage.addEventListener('pointerleave', () => {
		tilt.style.removeProperty('--g-rx');
		tilt.style.removeProperty('--g-ry');
		root.style.removeProperty('--g-px');
		root.style.removeProperty('--g-py');
	});
}
