/** Demo registry of the strings engine (used by StringsDemo.svelte and the gallery page). */
import { hashDemo } from './hash';
import { kmpSearchDemo } from './kmp';
import { prefixDemo } from './prefix';
import { trieDemo } from './trie';
import { zCompareDemo, zDemo } from './z';

export const strDemos = {
	prefix: prefixDemo,
	kmp: kmpSearchDemo,
	z: zDemo,
	'z-compare': zCompareDemo,
	hash: hashDemo,
	trie: trieDemo,
} as const;

export type StrDemoName = keyof typeof strDemos;
