/** Demo registry for the array-pointers engine (used by ArrayPointersDemo.svelte and the demo page). */
import { nextGreaterDemo } from './next-greater';
import { slidingMinDemo } from './sliding-min';

export const apDemos = {
	'next-greater': nextGreaterDemo,
	'sliding-min': slidingMinDemo,
} as const;

export type ApDemoName = keyof typeof apDemos;
