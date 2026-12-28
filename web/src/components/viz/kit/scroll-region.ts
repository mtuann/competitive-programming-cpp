/**
 * Keyboard access for `.cpv-scroll` wrappers (a wide drawing that scrolls sideways on phones).
 *
 * A region that scrolls must be reachable by keyboard (axe: scrollable-region-focusable), so while the
 * content overflows the wrapper becomes a named tab stop: tabindex="0", role="region" and an aria-label,
 * the same pattern as Player's code panel and theme.css `.katex-display[tabindex]`. While it fits, the
 * attributes are removed again, so drawings that do not scroll add no tab stop.
 *
 * Two entry points, same logic: the `scrollRegion` Svelte action (wrappers inside hydrated islands, also
 * ones created later), and `watchScrollRegions` (overrides/MarkdownContent page script), for the kit figures
 * that are rendered on the server only and never hydrate.
 *
 * The name carries a page-wide number so several regions on one page stay distinct (axe: landmark-unique).
 */
import { openSharedPlayer } from './share-scroll';

const WORD: Record<string, string> = { en: 'Scrollable drawing', vi: 'Hình vẽ cuộn ngang' };

export function updateScrollRegion(node: HTMLElement) {
	const scrolls = node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1;
	if (scrolls) {
		if (node.getAttribute('role') === 'region') return;
		const lang = (node.closest('[lang]')?.getAttribute('lang') ?? 'en').slice(0, 2).toLowerCase();
		const n = [...document.querySelectorAll('.cpv-scroll')].indexOf(node) + 1;
		node.tabIndex = 0;
		node.setAttribute('role', 'region');
		node.setAttribute('aria-label', `${WORD[lang] ?? WORD.en} ${n}`);
	} else if (node.hasAttribute('tabindex')) {
		node.removeAttribute('tabindex');
		node.removeAttribute('role');
		node.removeAttribute('aria-label');
	}
}

/**
 * Page start-up of the kit, called once by overrides/MarkdownContent: scrolls to the player of a share link (also when
 * one is opened while the page is open), then observes every `.cpv-scroll` under `root` (sizes change with the
 * viewport, fonts and hydration).
 */
export function watchScrollRegions(root: ParentNode = document) {
	openSharedPlayer();
	addEventListener('hashchange', openSharedPlayer);
	if (typeof ResizeObserver !== 'function') return;
	const ro = new ResizeObserver((entries) => {
		for (const { target } of entries) {
			const box = (target as HTMLElement).closest<HTMLElement>('.cpv-scroll');
			if (box) updateScrollRegion(box);
		}
	});
	root.querySelectorAll<HTMLElement>('.cpv-scroll').forEach((box) => {
		ro.observe(box);
		if (box.firstElementChild) ro.observe(box.firstElementChild);
	});
}

/** Svelte action: `<div class="cpv-scroll" use:scrollRegion>`. */
export function scrollRegion(node: HTMLElement) {
	if (typeof ResizeObserver !== 'function') return {};
	const ro = new ResizeObserver(() => updateScrollRegion(node));
	ro.observe(node);
	if (node.firstElementChild) ro.observe(node.firstElementChild);
	updateScrollRegion(node);
	return { destroy: () => ro.disconnect() };
}
