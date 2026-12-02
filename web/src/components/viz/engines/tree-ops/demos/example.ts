import type { TreeInput } from '../types';

/**
 * Shared example tree of the demos (11 nodes, depth 4):
 *            0
 *        1       2
 *      3   4       5
 *     6 7         8 9
 *       10
 */
export const EXAMPLE_TREE: TreeInput = { n: 11, parent: [-1, 0, 0, 1, 1, 2, 3, 3, 5, 5, 7], root: 0 };
