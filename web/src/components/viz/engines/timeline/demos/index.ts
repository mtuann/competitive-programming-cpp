/** Demo registry for the timeline engine. */
import { maxOverlapDemo } from './max-overlap';
import { mergeDemo } from './merge';
import { schedulingDemo } from './scheduling';

export const tlDemos = {
	'max-overlap': maxOverlapDemo,
	scheduling: schedulingDemo,
	merge: mergeDemo,
} as const;

export type TlDemoName = keyof typeof tlDemos;
