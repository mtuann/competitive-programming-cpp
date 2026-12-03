/**
 * The KMP page's two visualizers: the strings engine's prefix-function and KMP-search demos (both run the
 * lines of templates/strings/kmp.cpp), opened on the page's worked examples.
 */
import type { EngineDemo } from '../kit/stepper/demo';
import { prefixDemo } from '../engines/strings/demos/prefix';
import { kmpSearchDemo, type KmpInput } from '../engines/strings/demos/kmp';
import type { StrFrame } from '../engines/strings/types';

/** Worked example of the prefix function (pi = 0 0 1 2 3 0 1, a fall-back chain 3 → 1 → 0 at i = 5). */
export const PI_EXAMPLE = 'ababaca';
/** Worked example of the search: overlapping matches and one mismatch in the middle. */
export const SEARCH_EXAMPLE: KmpInput = { text: 'abababcababab', pattern: 'abab' };

export const kmpPagePrefixDemo: EngineDemo<string, StrFrame> = { ...prefixDemo, id: 'kmp-page-prefix', example: PI_EXAMPLE };
export const kmpPageSearchDemo: EngineDemo<KmpInput, StrFrame> = { ...kmpSearchDemo, id: 'kmp-page-search', example: SEARCH_EXAMPLE };
