/**
 * The site's own small icon set: one 24 x 24 path per icon, drawn with `currentColor`, so an icon looks the same on
 * every operating system and follows the theme (emoji do not). Astro pages use Icon.astro; a Svelte component can read
 * the paths and draw `<svg viewBox="0 0 24 24" fill="currentColor"><path d={ICONS.play} /></svg>`.
 */
export const ICONS = {
	first: 'M6 5h2.4v14H6zM19 5v14L9.5 12z',
	prev: 'M17 5v14L7 12z',
	play: 'M7 4.5v15l12-7.5z',
	pause: 'M6.5 5h4v14h-4zM13.5 5h4v14h-4z',
	next: 'M7 5v14l10-7z',
	link: 'M10.6 13.4a1 1 0 0 1-1.4 0 5 5 0 0 1 0-7.1l2.8-2.8a5 5 0 0 1 7.1 7.1l-1.6 1.6a1 1 0 0 1-1.4-1.4l1.6-1.6a3 3 0 1 0-4.3-4.3l-2.8 2.8a3 3 0 0 0 0 4.3 1 1 0 0 1 0 1.4zm2.8-2.8a1 1 0 0 1 1.4 0 5 5 0 0 1 0 7.1L12 20.5a5 5 0 0 1-7.1-7.1l1.6-1.6a1 1 0 0 1 1.4 1.4l-1.6 1.6a3 3 0 1 0 4.3 4.3l2.8-2.8a3 3 0 0 0 0-4.3 1 1 0 0 1 0-1.4z',
	hint: 'M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2zM9 19.5h6V21a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z',
	key: 'M8 6.5a5.5 5.5 0 1 0 5.2 7.3H16V17h3.5v-3.2H22v-3.6h-8.8A5.5 5.5 0 0 0 8 6.5zM8 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
	check: 'M9.3 18.6 3.4 12.7l2-2 3.9 3.9L18.6 5.4l2 2z',
	cross: 'M6.5 4.4 12 9.9l5.5-5.5 2.1 2.1-5.5 5.5 5.5 5.5-2.1 2.1-5.5-5.5-5.5 5.5-2.1-2.1L9.9 12 4.4 6.5z',
	clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.2a7.8 7.8 0 1 1 0 15.6 7.8 7.8 0 0 1 0-15.6zm-1.1 2.6h2.2v4.7l3.4 3.4-1.6 1.6-4-4.1z',
	present: 'M3 4h18v12H3zm2 2v8h14V6zM11 16h2v2.2l3.2 2.3-1.2 1.6-3-2.2-3 2.2-1.2-1.6 3.2-2.3z',
} as const;

export type IconName = keyof typeof ICONS;
