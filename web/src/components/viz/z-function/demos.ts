/**
 * The Z-Function page's visualizers: the strings engine's Z demo (runs z_function of
 * templates/strings/z-function.cpp) opened on the page's worked example, and the naive-vs-Z counter.
 */
import type { EngineDemo } from '../kit/stepper/demo';
import { zCompareDemo, zDemo } from '../engines/strings/demos/z';
import type { StrFrame } from '../engines/strings/types';

/** Worked example: both inside-the-box cases (i = 5 copies exactly, i = 9 touches r and extends). */
export const Z_EXAMPLE = 'aabcaabxaaaz';
/** Naive vs Z on a string where the naive loop is quadratic. */
export const COMPARE_EXAMPLE = 'aaaaaaaaaaab';

export const zPageDemo: EngineDemo<string, StrFrame> = { ...zDemo, id: 'z-page', example: Z_EXAMPLE };
export const zPageCompareDemo: EngineDemo<string, StrFrame> = { ...zCompareDemo, id: 'z-page-compare', example: COMPARE_EXAMPLE };
