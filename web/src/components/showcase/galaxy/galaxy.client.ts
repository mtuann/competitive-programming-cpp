/**
 * Client side of the Algorithm Galaxy (the picture itself is static SVG from Galaxy.astro):
 * - hover / focus a star: light up its prerequisite chain and what it unlocks, show a tooltip;
 * - hover / focus an area (rim label or legend): light up that area;
 * - the learning wave: one pulse per prerequisite arc, timed by distance from the center (Web Animations API);
 * - a slight 3D tilt and star-dust parallax under a fine pointer.
 * Motion is skipped under prefers-reduced-motion and paused off-screen or in a hidden tab.
 */
import { ancestors, pulseWindow, WAVE_END, WAVE_START } from './galaxy-layout';

/** Length of one learning-wave loop. Every looping animation's period divides it (the README GIF relies on that). */
export const WAVE_MS = 6000;

const ids = (s?: string) => (s ? s.split(' ') : []);

export function initGalaxies() {
	for (const root of document.querySelectorAll<HTMLElement>('[data-galaxy]:not([data-ready])')) init(root);
}

function init(root: HTMLElement) {
	root.dataset.ready = '';
	const stage = root.querySelector<HTMLElement>('.g-stage')!;
	const tilt = root.querySelector<HTMLElement>('.g-tilt')!;
	const tip = root.querySelector<HTMLElement>('.g-tip')!;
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
	const clear = () => {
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

	const starOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<SVGAElement>('.g-star') : null);
	const areaOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('.g-area, .g-legend a') : null);
	let timer: ReturnType<typeof setTimeout> | undefined;
	const settle = () => {
		clearTimeout(timer);
		timer = setTimeout(() => {
			const f = document.activeElement;
			if (f instanceof SVGAElement && f.classList.contains('g-star') && root.contains(f)) showStar(f, true);
			else if (f && areaOf(f) && root.contains(f)) showArea(areaOf(f)!.dataset.area!);
			else clear();
		}, 80);
	};

	root.addEventListener('pointerover', (e) => {
		if (e.pointerType === 'touch') return; // a tap simply opens the topic
		const s = starOf(e.target);
		const a = areaOf(e.target);
		if (s) {
			clearTimeout(timer);
			showStar(s, true);
		} else if (a) {
			clearTimeout(timer);
			showArea(a.dataset.area!);
		}
	});
	root.addEventListener('pointerout', (e) => {
		if ((starOf(e.target) || areaOf(e.target)) && !starOf(e.relatedTarget) && !areaOf(e.relatedTarget)) settle();
	});
	root.addEventListener('focusin', (e) => {
		const s = starOf(e.target);
		const a = areaOf(e.target);
		clearTimeout(timer);
		if (s) showStar(s, true);
		else if (a) showArea(a.dataset.area!);
	});
	root.addEventListener('focusout', (e) => {
		if (!starOf(e.relatedTarget) && !areaOf(e.relatedTarget)) settle();
	});
	root.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			clear();
			(document.activeElement as HTMLElement | null)?.blur();
		}
	});

	// ---- learning wave ----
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
					{ duration: WAVE_MS, iterations: Infinity, easing: 'linear' },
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
					{ duration: WAVE_MS, iterations: Infinity, easing: 'linear' },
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
					{ duration: WAVE_MS, iterations: Infinity },
				),
			);
		}
	};
	const dropWave = () => {
		for (const a of waves) a.cancel();
		waves.length = 0;
		pulses.replaceChildren();
	};

	let visible = false;
	const sync = () => {
		const run = visible && !document.hidden && !reduce.matches;
		if (reduce.matches) dropWave();
		else if (run) buildWave();
		for (const a of root.getAnimations({ subtree: true })) {
			if (run) a.play();
			else a.pause();
		}
	};
	new IntersectionObserver((entries) => {
		visible = entries.some((e) => e.isIntersecting);
		sync();
	}).observe(root);
	document.addEventListener('visibilitychange', sync);
	reduce.addEventListener('change', sync);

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
