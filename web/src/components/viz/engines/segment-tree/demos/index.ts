/** Demo registry of the segment-tree engine (used by SegTreeDemo.svelte and the gallery page). */
import { buildDemo } from './build';
import { descentDemo } from './descent';
import { iterQueryDemo, updateDemo } from './iterative';
import { kthDemo } from './kth';
import { lazyDemo } from './lazy';
import { setDemo } from './point';
import { minQueryDemo, sumQueryDemo } from './query';

export const stDemos = {
	build: buildDemo,
	set: setDemo,
	update: updateDemo,
	sum: sumQueryDemo,
	min: minQueryDemo,
	descent: descentDemo,
	kth: kthDemo,
	lazy: lazyDemo,
	iterative: iterQueryDemo,
} as const;

export type StDemoName = keyof typeof stDemos;
