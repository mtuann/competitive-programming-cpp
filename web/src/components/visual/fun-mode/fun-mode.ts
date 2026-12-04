/**
 * Fun mode: the playful layer of the site (the mascot Đức / Duck, Bug Zoo creature drawings, comic frames) can be
 * switched off by the reader. Convention shared by every phase-A visual component:
 *
 * - Decorative art carries the class `fun-only`. When `<html data-fun="off">`, `fun-only` elements are hidden
 *   (fun-mode.css). Information never lives only in `fun-only` art: a badge keeps its text name, a callout keeps its text.
 * - The choice is stored in localStorage under FUN_MODE_KEY ('off' = hidden; anything else = shown, the default).
 * - FUN_MODE_HEAD_SCRIPT applies the stored choice before the first paint when it is added to the <head>
 *   (astro.config.mjs `head`, see the report); FunModeToggle.astro runs the same code where it is placed.
 */
export const FUN_MODE_KEY = 'cp-fun-mode';
export const FUN_MODE_ATTR = 'data-fun';
export const FUN_ONLY_CLASS = 'fun-only';

/** Inline script for the page head: reads the stored choice and sets data-fun on <html> before paint. */
export const FUN_MODE_HEAD_SCRIPT = `try{if(localStorage.getItem('${FUN_MODE_KEY}')==='off')document.documentElement.setAttribute('${FUN_MODE_ATTR}','off')}catch(e){}`;

/** True when the stored value means "fun mode on" (the default when nothing is stored). */
export function funModeOn(stored: string | null): boolean {
	return stored !== 'off';
}

/** True when fun mode is on for this page right now (no `data-fun="off"` on <html>). Browser only. */
export function funModeActive(): boolean {
	return document.documentElement.getAttribute(FUN_MODE_ATTR) !== 'off';
}

/** Calls `cb` whenever the fun-mode switch changes (it toggles `data-fun` on <html>). Browser only. */
export function onFunModeChange(cb: (on: boolean) => void): void {
	new MutationObserver(() => cb(funModeActive())).observe(document.documentElement, { attributes: true, attributeFilter: [FUN_MODE_ATTR] });
}
