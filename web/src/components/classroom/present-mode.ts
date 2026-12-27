/**
 * Presentation mode, loaded only when the URL has `?present=1` (see ClassroomTools.astro). The page becomes slides:
 * the title slide, then one slide per H2 and H3 (an H3 slide repeats its H2 as a small header). Nothing is cloned or re-rendered: the existing blocks of the Markdown
 * content are only shown or hidden, so visualizers (Svelte islands) keep running and keep their state across slides.
 * Slide logic (splitting, hash, keys) lives in src/lib/present.ts.
 */
import './present-mode.css';
import { shareKeyOf } from '../viz/kit/share-scroll';
import { assignSlides, clampSlide, hashForSlide, keyAction, slideFromHash, withoutPresent } from '../../lib/present';

const STRINGS = {
	en: { bar: 'Presentation controls', prev: 'Previous slide', next: 'Next slide', theme: 'Switch light / dark', exit: 'Exit presentation (Esc)' },
	vi: { bar: 'Điều khiển trình chiếu', prev: 'Trang chiếu trước', next: 'Trang chiếu sau', theme: 'Đổi nền sáng / tối', exit: 'Thoát trình chiếu (Esc)' },
};

const OFF = 'cp-slide-off';
/** The H2 shown small above an H3 slide. */
const HEADER = 'cp-slide-section';

/** Keys typed into these stay with them (text fields, sliders, select boxes, tab lists of a visualizer). */
const OWN_KEYS = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="slider"], [role="tab"], [role="spinbutton"]';

export function startPresentation(): void {
	const content = document.querySelector<HTMLElement>('main .sl-markdown-content');
	if (!content || document.documentElement.hasAttribute('data-present')) return;
	const html = document.documentElement;
	const t = STRINGS[html.lang.startsWith('vi') ? 'vi' : 'en'];

	const levelOf = (el: Element) => (el.matches('h2, .sl-heading-wrapper.level-h2') ? 2 : el.matches('h3, .sl-heading-wrapper.level-h3') ? 3 : 0);
	const blocks = Array.from(content.children) as HTMLElement[];
	const { slides, slideOf } = assignSlides(blocks.map(levelOf));
	const headingId = (b?: HTMLElement) => (b?.matches('h2, h3') ? b : b?.querySelector('h2, h3'))?.id || null;
	const slideIds: (string | null)[] = slides.map((s) => headingId(blocks[s.heading]));
	const count = slideIds.length;
	const titlePanel = document.getElementById('_top')?.closest<HTMLElement>('.content-panel') ?? null;

	/** The slide holding the element with this id: its top-level block's slide, or the title slide. */
	const slideOfId = (id: string): number | undefined => {
		const el = document.getElementById(id);
		if (!el) return undefined;
		if (titlePanel?.contains(el)) return 0;
		const i = blocks.findIndex((b) => b.contains(el));
		return i >= 0 ? slideOf[i] : undefined;
	};

	const bar = document.createElement('div');
	bar.className = 'cp-present-bar';
	bar.setAttribute('role', 'toolbar');
	bar.setAttribute('aria-label', t.bar);
	const button = (act: string, label: string, text: string) =>
		`<button type="button" data-act="${act}" aria-label="${label}" title="${label}">${text}</button>`;
	bar.innerHTML = `${button('prev', t.prev, '‹')}<span class="count" aria-live="polite"></span>${button('next', t.next, '›')}${button('theme', t.theme, '◐')}${button('exit', t.exit, '✕')}`;
	const counter = bar.querySelector<HTMLElement>('.count')!;

	let current = -1;
	const show = (index: number, hash: 'slide' | 'keep' = 'slide') => {
		const next = clampSlide(index, count);
		if (next !== current) {
			const { heading, section } = slides[next];
			blocks.forEach((b, i) => {
				const header = i === section && section !== heading;
				b.classList.toggle(OFF, slideOf[i] !== next && !header);
				b.classList.toggle(HEADER, header);
			});
			html.dataset.presentSlide = String(next);
			counter.textContent = `${next + 1} / ${count}`;
			bar.querySelector<HTMLButtonElement>('[data-act="prev"]')!.disabled = next === 0;
			bar.querySelector<HTMLButtonElement>('[data-act="next"]')!.disabled = next === count - 1;
			// Focus inside a block that was just hidden would be lost; park it on the page.
			if (document.activeElement instanceof HTMLElement && content.contains(document.activeElement) && document.activeElement.closest(`.${OFF}`))
				document.activeElement.blur();
			current = next;
		}
		if (hash === 'slide') history.replaceState(history.state, '', hashForSlide(next, slideIds));
		window.scrollTo(0, 0);
	};

	const act = (action: string | null | undefined) => {
		if (action === 'next') show(current + 1);
		else if (action === 'prev') show(current - 1);
		else if (action === 'first') show(0);
		else if (action === 'last') show(count - 1);
		else if (action === 'theme') {
			const theme = html.dataset.theme === 'light' ? 'dark' : 'light';
			// Starlight's own menu makes the change, so the page, the stored choice and the menu agree after the lesson.
			const menu = document.querySelector<HTMLSelectElement>('starlight-theme-select select');
			if (menu) {
				menu.value = theme;
				menu.dispatchEvent(new Event('change', { bubbles: true }));
			} else html.dataset.theme = theme;
		} else if (action === 'exit') exit();
	};

	const onKey = (e: KeyboardEvent) => {
		if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
		const target = e.target instanceof Element ? e.target : null;
		if (target?.closest(OWN_KEYS)) return;
		// Focus inside a visualizer: its own keys (arrows step, Space plays, Home/End) win; a clicker's PageUp/PageDown
		// and Escape still drive the slides.
		if (target?.closest('astro-island') && !['PageUp', 'PageDown', 'Escape'].includes(e.key)) return;
		// Space and Enter on a focused button or link press it, as usual.
		if ((e.key === ' ' || e.key === 'Enter') && target?.closest('button, a, summary')) return;
		const root = document.scrollingElement ?? html;
		const atTop = root.scrollTop <= 2;
		const atBottom = root.scrollTop + window.innerHeight >= root.scrollHeight - 2;
		const action = keyAction(e.key, e.shiftKey, atTop, atBottom);
		if (!action) return;
		e.preventDefault();
		act(action);
	};

	const onHash = () => {
		const slide = slideFromHash(location.hash, slideIds, slideOfId);
		if (slide === undefined) return;
		show(slide, 'keep');
		const id = decodeURIComponent(location.hash.slice(1));
		if (!slideIds.includes(id) && !/^slide-\d+$/.test(id)) document.getElementById(id)?.scrollIntoView();
	};

	const onClick = (e: MouseEvent) => {
		const btn = (e.target as Element | null)?.closest<HTMLButtonElement>('button[data-act]');
		if (btn) act(btn.dataset.act);
	};

	function exit() {
		window.removeEventListener('keydown', onKey);
		window.removeEventListener('hashchange', onHash);
		bar.remove();
		for (const b of blocks) b.classList.remove(OFF, HEADER);
		titlePanel?.classList.remove('cp-present-title');
		html.removeAttribute('data-present');
		html.removeAttribute('data-present-slide');
		const id = slideIds[current];
		const url = new URL(withoutPresent(location.href), location.href);
		url.hash = id ? `#${id}` : '';
		history.replaceState(history.state, '', url.pathname + url.search + url.hash);
		if (id) document.getElementById(id)?.scrollIntoView();
		else window.scrollTo(0, 0);
	}

	html.setAttribute('data-present', '');
	titlePanel?.classList.add('cp-present-title');
	bar.addEventListener('click', onClick);
	document.body.append(bar);
	window.addEventListener('keydown', onKey);
	window.addEventListener('hashchange', onHash);

	const start = slideFromHash(location.hash, slideIds, slideOfId);
	// A share link of a visualizer (`#key=input~step`) opens on the slide of its player, which reads the hash itself.
	const shared = shareKeyOf(location.hash);
	const player = shared ? document.querySelector<HTMLElement>(`.player[data-cpv-key="${shared}"]`) : null;
	const at = player ? blocks.findIndex((b) => b.contains(player)) : -1;
	if (at >= 0) show(slideOf[at], 'keep');
	else if (start === undefined) show(0, location.hash ? 'keep' : 'slide');
	else onHash();
}
