/**
 * Opens a visualizer share link (`#<key>=<input>~<step>`) at its player. The hash names no element id, so the browser
 * stays at the top of the page, and the player (hydrated only when visible) would not even read its input. Scrolling
 * to it makes it hydrate, and its own onMount then restores the input and the step.
 */
const SHARE = /^#([\w-]+)=/;

/** The key of a share link, or null when the hash is an ordinary anchor. */
export const shareKeyOf = (hash: string): string | null => SHARE.exec(hash)?.[1] ?? null;

export function openSharedPlayer() {
	const key = shareKeyOf(location.hash);
	if (!key) return;
	// The first one when a page shows the same demo twice.
	const find = () => document.querySelector<HTMLElement>(`.player[data-cpv-key="${key}"]`);
	const player = find();
	if (!player) return;
	for (let d = player.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
	// Fonts, islands above and the restored example move the player while the page settles: keep it in place until the
	// reader does something, for two seconds at most.
	const place = () => find()?.scrollIntoView({ block: 'start', behavior: 'instant' });
	const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
	const EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
	const stop = () => {
		ro?.disconnect();
		for (const e of EVENTS) removeEventListener(e, stop);
	};
	for (const e of EVENTS) addEventListener(e, stop, { passive: true });
	setTimeout(stop, 2000);
	place();
	ro?.observe(document.body);
}
