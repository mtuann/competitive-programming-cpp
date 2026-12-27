/**
 * Smallest scale of a drawing on a phone. The kit's smallest text is 12 px (kit.css), so at 0.85 it is still
 * above 10 px; a wider drawing then scrolls sideways inside its own `.cpv-scroll` box instead of shrinking.
 */
export const PHONE_SCALE = 0.85;

/**
 * Inline style of a kit SVG that is `width` units wide: never larger than drawn, and (kit.css) on phones never
 * smaller than PHONE_SCALE. `minScale` also sets a floor on wide screens; `minScale = 0` turns both floors off,
 * for a drawing whose parent already scales and scrolls it.
 */
export function svgFit(width: number, minScale?: number, maxWidth = width): string {
	const max = `max-width:${maxWidth}px`;
	if (minScale === 0) return max;
	const phone = `${max};--cpv-min:${Math.floor(Math.min(maxWidth, width * Math.max(PHONE_SCALE, minScale ?? 0)))}px`;
	return minScale ? `${phone};--cpv-min-wide:${Math.ceil(width * minScale)}px` : phone;
}
