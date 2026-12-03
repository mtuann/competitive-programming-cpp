/**
 * Red-black insertion (CLRS 3rd ed., RB-INSERT and RB-INSERT-FIXUP) and a plain unbalanced BST, for the figures of the
 * Balanced BSTs page: the same keys through several members of the family. Not a visualizer: one snapshot per insert.
 */

export interface RbTree {
	key: number[];
	left: number[];
	right: number[];
	parent: number[];
	red: boolean[];
	root: number;
}

export interface RbInsertLog {
	key: number;
	/** fix-up cases applied, in order: 1 = red uncle (recolor), 2 = zig-zag (rotate the parent), 3 = straight line (rotate the grandparent) */
	cases: number[];
}

export function rbInsertAll(keys: number[]): { tree: RbTree; log: RbInsertLog[] } {
	const T: RbTree = { key: [0], left: [0], right: [0], parent: [0], red: [false], root: 0 };
	const log: RbInsertLog[] = [];
	const rotL = (x: number) => {
		const y = T.right[x];
		T.right[x] = T.left[y];
		if (T.left[y]) T.parent[T.left[y]] = x;
		T.parent[y] = T.parent[x];
		if (!T.parent[x]) T.root = y;
		else if (x === T.left[T.parent[x]]) T.left[T.parent[x]] = y;
		else T.right[T.parent[x]] = y;
		T.left[y] = x;
		T.parent[x] = y;
	};
	const rotR = (x: number) => {
		const y = T.left[x];
		T.left[x] = T.right[y];
		if (T.right[y]) T.parent[T.right[y]] = x;
		T.parent[y] = T.parent[x];
		if (!T.parent[x]) T.root = y;
		else if (x === T.right[T.parent[x]]) T.right[T.parent[x]] = y;
		else T.left[T.parent[x]] = y;
		T.right[y] = x;
		T.parent[x] = y;
	};
	for (const k of keys) {
		const cases: number[] = [];
		let z = T.key.length;
		T.key.push(k), T.left.push(0), T.right.push(0), T.parent.push(0), T.red.push(true);
		let y = 0;
		let x = T.root;
		while (x) {
			y = x;
			x = k < T.key[x] ? T.left[x] : T.right[x];
		}
		T.parent[z] = y;
		if (!y) T.root = z;
		else if (k < T.key[y]) T.left[y] = z;
		else T.right[y] = z;
		while (T.red[T.parent[z]]) {
			const p = T.parent[z];
			const g = T.parent[p];
			if (p === T.left[g]) {
				const u = T.right[g];
				if (T.red[u]) {
					T.red[p] = false, T.red[u] = false, T.red[g] = true;
					z = g;
					cases.push(1);
				} else {
					if (z === T.right[p]) {
						z = p;
						rotL(z);
						cases.push(2);
					}
					T.red[T.parent[z]] = false;
					T.red[T.parent[T.parent[z]]] = true;
					rotR(T.parent[T.parent[z]]);
					cases.push(3);
				}
			} else {
				const u = T.left[g];
				if (T.red[u]) {
					T.red[p] = false, T.red[u] = false, T.red[g] = true;
					z = g;
					cases.push(1);
				} else {
					if (z === T.left[p]) {
						z = p;
						rotR(z);
						cases.push(2);
					}
					T.red[T.parent[z]] = false;
					T.red[T.parent[T.parent[z]]] = true;
					rotL(T.parent[T.parent[z]]);
					cases.push(3);
				}
			}
		}
		T.red[T.root] = false;
		T.red[0] = false;
		log.push({ key: k, cases });
	}
	return { tree: T, log };
}

/** Checks the red-black properties; returns the number of black nodes on every root-to-empty path, root included (null if a property fails). */
export function rbCheck(T: RbTree): number | null {
	if (T.red[T.root]) return null;
	const bh = (v: number): number | null => {
		if (!v) return 0;
		if (T.red[v] && (T.red[T.left[v]] || T.red[T.right[v]])) return null;
		const a = bh(T.left[v]);
		const b = bh(T.right[v]);
		if (a === null || b === null || a !== b) return null;
		return a + (T.red[v] ? 0 : 1);
	};
	return bh(T.root);
}

export function treeHeight(left: number[], right: number[], v: number): number {
	return v ? 1 + Math.max(treeHeight(left, right, left[v]), treeHeight(left, right, right[v])) : 0;
}

/** A plain BST (no balancing), inserted in the given order. */
export function plainBst(keys: number[]) {
	const key = [0];
	const left = [0];
	const right = [0];
	let root = 0;
	for (const k of keys) {
		const z = key.length;
		key.push(k), left.push(0), right.push(0);
		if (!root) {
			root = z;
			continue;
		}
		let v = root;
		while (true) {
			if (k < key[v]) {
				if (!left[v]) {
					left[v] = z;
					break;
				}
				v = left[v];
			} else {
				if (!right[v]) {
					right[v] = z;
					break;
				}
				v = right[v];
			}
		}
	}
	return { key, left, right, root };
}
