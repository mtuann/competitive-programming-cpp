/** Layout helpers for kit primitives. Pure functions, unit-tested in kit/layout.test.ts. */

export interface TreeNodeIn {
	id: string | number;
	parent?: string | number | null;
}

export interface Placed {
	x: number;
	y: number;
	depth: number;
}

/**
 * Tidy layout for a rooted tree: leaves get consecutive slots left to right (in input order),
 * each parent is centred over its children. Returns positions in "slot" units (x) and depth (y).
 * Works for any number of roots (a forest is laid out side by side).
 */
export function layoutTree<T extends TreeNodeIn>(nodes: T[]): Map<T['id'], Placed> {
	const children = new Map<T['id'], T['id'][]>();
	const roots: T['id'][] = [];
	for (const n of nodes) {
		if (n.parent === undefined || n.parent === null) roots.push(n.id);
		else {
			const list = children.get(n.parent as T['id']) ?? [];
			list.push(n.id);
			children.set(n.parent as T['id'], list);
		}
	}
	const pos = new Map<T['id'], Placed>();
	let next = 0;
	const place = (id: T['id'], depth: number): number => {
		const kids = children.get(id) ?? [];
		let x: number;
		if (kids.length === 0) x = next++;
		else {
			const xs = kids.map((k) => place(k, depth + 1));
			x = (xs[0] + xs[xs.length - 1]) / 2;
		}
		pos.set(id, { x, y: depth, depth });
		return x;
	};
	for (const r of roots) place(r, 0);
	return pos;
}

/** Evenly spaced points on a circle, starting at the top, clockwise. Coordinates in [0, 1]. */
export function circleLayout(count: number): { x: number; y: number }[] {
	return Array.from({ length: count }, (_, i) => {
		const a = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(count, 1);
		return { x: 0.5 + 0.45 * Math.cos(a), y: 0.5 + 0.45 * Math.sin(a) };
	});
}

/** Layered layout: `layers[k]` lists node ids at column k (left to right). Coordinates in [0, 1]. */
export function layeredLayout<Id>(layers: Id[][]): Map<Id, { x: number; y: number }> {
	const out = new Map<Id, { x: number; y: number }>();
	layers.forEach((layer, k) => {
		layer.forEach((id, j) => {
			out.set(id, {
				x: layers.length === 1 ? 0.5 : k / (layers.length - 1),
				y: layer.length === 1 ? 0.5 : j / (layer.length - 1),
			});
		});
	});
	return out;
}
