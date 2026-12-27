/**
 * Which control of a player keeps a key for itself. Text fields, option lists and scrolling panels keep every key,
 * the step slider too (it already steps with the same keys), a button only Space and Enter (they press it). Every
 * other key belongs to the player: ← → Home End step after a click on "Next step", and never scroll the page.
 */
const KEEPS_ALL = 'input, select, textarea, pre.code, .cpv-scroll[tabindex]';

/** True when the player (not the focused control) should handle this key. */
export function playerKey(event: Pick<KeyboardEvent, 'key' | 'target' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean {
	if (event.ctrlKey || event.metaKey || event.altKey) return false; // browser shortcuts, e.g. Alt+← = back
	const target = event.target as Element;
	if (target.closest(KEEPS_ALL)) return false;
	return !((event.key === ' ' || event.key === 'Enter') && target.closest('button, a, summary'));
}
