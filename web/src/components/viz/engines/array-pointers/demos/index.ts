/** Demo registry for the array-pointers engine (used by ArrayPointersDemo.svelte and the demo page). */
import { kmpDemo } from './kmp-prefix';
import { nextGreaterDemo } from './next-greater';
import { slidingMinDemo } from './sliding-min';
import { zDemo } from './z-function';

export const apDemos = {
	'next-greater': nextGreaterDemo,
	'sliding-min': slidingMinDemo,
	'kmp-prefix': kmpDemo,
	'z-function': zDemo,
} as const;

export type ApDemoName = keyof typeof apDemos;
