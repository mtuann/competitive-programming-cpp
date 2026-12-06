/**
 * The pictograms MemoryHook can show on the left of a hook (`icon="..."`). The drawings live in MemoryHook.astro,
 * one 32 x 32 SVG each; this list is the source of the `icon` prop type and of the authoring preview.
 */
export const HOOK_ICONS = [
	'bulb',
	'pin',
	'loop',
	'arrows',
	'key',
	'knot',
	'clock',
	'gears',
	'staircase',
	'umbrellas',
	'tape-measure',
	'traffic-light',
	'shoelace',
	'rubber-band',
	'turn-signal',
	'mirror',
	'venn',
	'cube',
	'split',
] as const;

export type HookIcon = (typeof HOOK_ICONS)[number];
