// @ts-check
import { defineEcConfig } from '@astrojs/starlight/expressive-code';

/**
 * Expressive Code makes a code block that scrolls sideways keyboard-reachable: it sets tabindex="0" and
 * role="region" on the <pre> (and removes both when the block stops scrolling). Those regions have no name, so a
 * page with several wide code blocks has several identical "region" landmarks (axe: landmark-unique). This module
 * names each such region after its file title, or "Code block N" when it has none, and drops the name again when
 * Expressive Code removes the role. It runs in the browser as an inline module, so it must stay self-contained.
 */
function nameScrollRegions() {
	const vi = (document.documentElement.lang || '').toLowerCase().startsWith('vi');
	const MARK = 'data-cp-region-name';
	/** @param {Element} pre */
	const update = (pre) => {
		if (pre.getAttribute('role') !== 'region') {
			if (pre.hasAttribute(MARK)) {
				pre.removeAttribute('aria-label');
				pre.removeAttribute(MARK);
			}
			return;
		}
		if (pre.hasAttribute('aria-label') && !pre.hasAttribute(MARK)) return;
		const n = [...document.querySelectorAll('.expressive-code pre')].indexOf(pre) + 1;
		const title = pre.closest('figure')?.querySelector('.title')?.textContent?.trim();
		const base = `${vi ? 'Khối mã' : 'Code block'} ${n}`;
		pre.setAttribute('aria-label', title ? `${base}: ${title}` : base);
		pre.setAttribute(MARK, '');
	};
	new MutationObserver((records) => {
		for (const r of records) if (r.target instanceof Element && r.target.matches('.expressive-code pre')) update(r.target);
	}).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['role'] });
	document.querySelectorAll('.expressive-code pre[role="region"]').forEach(update);
}

export default defineEcConfig({
	plugins: [
		{
			name: 'cp: name scrollable code regions',
			jsModules: [`try{(${nameScrollRegions.toString()})()}catch(e){console.error('[cp] name-scroll-regions failed:',e)}`],
		},
	],
});
