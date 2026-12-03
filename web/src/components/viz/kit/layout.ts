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
 * each parent is centered over its children. Returns positions in "slot" units (x) and depth (y).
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

/**
 * Tidy layout with per-node widths (drawing units): leaves are packed left to right, each `width(id)`
 * wide with `gap` between them; parents are centered over their children. Returns the center x of each
 * node and its depth. Used by TreeView when some node sets its own width.
 */
export function layoutTreeSized<T extends TreeNodeIn>(nodes: T[], width: (n: T) => number, gap: number): Map<T['id'], { x: number; depth: number }> {
	const byId = new Map(nodes.map((n) => [n.id, n]));
	const children = new Map<T['id'], T[]>();
	const roots: T[] = [];
	for (const n of nodes) {
		if (n.parent === undefined || n.parent === null || !byId.has(n.parent as T['id'])) roots.push(n);
		else {
			const list = children.get(n.parent as T['id']) ?? [];
			list.push(n);
			children.set(n.parent as T['id'], list);
		}
	}
	const pos = new Map<T['id'], { x: number; depth: number }>();
	let next = 0;
	const place = (n: T, depth: number): number => {
		const kids = children.get(n.id) ?? [];
		let x: number;
		if (kids.length === 0) {
			x = next + width(n) / 2;
			next += width(n) + gap;
		} else {
			const xs = kids.map((k) => place(k, depth + 1));
			x = (xs[0] + xs[xs.length - 1]) / 2;
			// a parent wider than its children's span must not overlap what comes next
			next = Math.max(next, x + width(n) / 2 + gap);
		}
		pos.set(n.id, { x, depth });
		return x;
	};
	for (const r of roots) place(r, 0);
	return pos;
}

/**
 * Bends (GraphView `bend`) for edges of a drawn graph: an antiparallel pair u→v / v→u gets ±16, and an
 * edge whose straight line would pass through another node is curved around it. `pos` are node
 * positions in [0, 1]² as GraphView takes them; `width`, `height`, `radius` the GraphView props.
 */
export function edgeBends(
	edges: { from: number; to: number }[],
	pos: { x: number; y: number }[],
	opt: { directed: boolean; width: number; height: number; radius: number },
): number[] {
	const { directed, width, height, radius } = opt;
	const pad = radius + 8;
	const P = (v: number) => ({ x: pad + pos[v].x * (width - 2 * pad), y: pad + pos[v].y * (height - 2 * pad) });
	const pairs = new Set(directed ? edges.map((e) => `${e.from}>${e.to}`) : []);
	const clear = (a: { x: number; y: number }, b: { x: number; y: number }, bend: number, u: number, v: number) => {
		const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
		const mx = (a.x + b.x) / 2 + (-(b.y - a.y) / len) * bend;
		const my = (a.y + b.y) / 2 + ((b.x - a.x) / len) * bend;
		for (let k = 0; k < pos.length; k += 1) {
			if (k === u || k === v) continue;
			const c = P(k);
			for (let i = 1; i < 20; i += 1) {
				const t = i / 20;
				const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x;
				const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y;
				if (Math.hypot(x - c.x, y - c.y) < radius + 5) return false;
			}
		}
		return true;
	};
	return edges.map((e) => {
		if (directed && pairs.has(`${e.to}>${e.from}`)) return 16;
		const a = P(e.from);
		const b = P(e.to);
		for (const bend of [0, 28, -28, 50, -50, 75, -75]) if (clear(a, b, bend, e.from, e.to)) return bend;
		return 0;
	});
}
