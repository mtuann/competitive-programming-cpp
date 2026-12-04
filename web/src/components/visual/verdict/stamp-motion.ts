/**
 * One-shot entrance motion shared by VerdictStamp and WillItPass: elements with [data-vstamp] (stamp-down) or
 * [data-wip] (needle sweep) that are still below the fold when the page loads get `is-armed`, then `is-stamped`
 * once they scroll into view. Elements already on screen are left alone (no flash). Nothing runs with
 * prefers-reduced-motion or with fun mode off (<html data-fun="off">).
 */
let started = false;

export function armStamps(): void {
	if (started || typeof window === 'undefined') return;
	started = true;
	const run = () => {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const funOff = document.documentElement.dataset.fun === 'off';
		if (reduced || funOff || !('IntersectionObserver' in window)) return;
		const els = Array.from(document.querySelectorAll<HTMLElement>('[data-vstamp], [data-wip]'));
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (!e.isIntersecting) continue;
					const el = e.target as HTMLElement;
					io.unobserve(el);
					// Stagger stamps in the same row a little, so a poster lands like a hand stamping cards.
					const delay = Number(el.closest<HTMLElement>('[data-delay]')?.dataset.delay ?? 0);
					setTimeout(() => {
						el.classList.remove('is-armed');
						el.classList.add('is-stamped');
					}, delay);
				}
			},
			{ rootMargin: '0px 0px -12% 0px', threshold: 0.6 },
		);
		for (const el of els) {
			const r = el.getBoundingClientRect();
			if (r.top < innerHeight * 0.88) continue; // already visible: no motion
			el.classList.add('is-armed');
			io.observe(el);
		}
	};
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
	else run();
}
