<script lang="ts">
	import ArrowMarkers from './ArrowMarkers.svelte';
	import { arrowUrl } from './arrows';
	import type { Mark } from './marks';
	import { layoutTree, layoutTreeSized } from './layout';
	import { scrollRegion } from './scroll-region';
	import { svgFit } from './fit';
	import './kit.css';

	interface TreeNode {
		id: string | number;
		parent?: string | number | null;
		/** Main text inside the node. */
		label: string | number;
		/** Small second line inside the node (e.g. "[2, 5]"). */
		sub?: string;
		/** Small text above the node (e.g. a lazy tag "+3"). */
		badge?: string;
		mark?: Mark;
		/** Mark for the edge from the parent to this node. */
		edgeMark?: Mark;
		/** Text on the edge from the parent to this node (a character in a trie, a weight). */
		edgeLabel?: string;
		/** This node's box width (default: the shared `nodeWidth`); wider nodes get wider slots. */
		width?: number;
	}

	interface ExtraEdge {
		from: string | number;
		to: string | number;
		mark?: Mark;
		label?: string;
	}

	interface Props {
		nodes: TreeNode[];
		/** Non-tree edges drawn as dashed curves with an arrow head in the mark's color (suffix / failure links). */
		extraEdges?: ExtraEdge[];
		title?: string;
		/** What a screen reader says when there is no title (default: the caption). */
		label?: string;
		/** Node box width; grows automatically with the longest label. */
		nodeWidth?: number;
		/**
		 * Arrow heads on the tree edges: `down` (or true) points parent → child, `up` child → parent
		 * (DSU forests, parent pointers). Default: plain lines.
		 */
		directed?: boolean | 'down' | 'up';
		/** Horizontal gap between neighboring slots (default 10). */
		slotGap?: number;
		/** Vertical distance between levels (default 74). */
		levelHeight?: number;
		/**
		 * Smallest scale the drawing may shrink to on narrow screens (e.g. 0.8 keeps 14px labels ≥ 11px);
		 * below it the tree scrolls sideways. Default: shrink freely.
		 */
		minScale?: number;
		/** Text under the drawing, outside the SVG (a <figcaption>; long text wraps instead of being clipped). */
		caption?: string;
	}

	let { nodes, extraEdges = [], title, label, nodeWidth, directed = false, slotGap = 10, levelHeight = 74, minScale, caption }: Props = $props();

	/** Arrow head length: curves stop this far before the target border so the tip lands on it. */
	const HEAD = 10;
	const uid = $props.id();
	const dir = $derived(directed === true ? 'down' : directed || null);
	// nodes with their own `width` do not widen the shared default
	const longest = $derived(Math.max(1, ...nodes.filter((n) => n.width === undefined).map((n) => Math.max(String(n.label).length, (n.sub ?? '').length * 0.75))));
	const NW = $derived(nodeWidth ?? Math.max(44, 16 + longest * 9));
	const NH = $derived(nodes.some((n) => n.sub) ? 44 : 34);
	const titleH = $derived(title ? 20 : 0);
	const badgeH = $derived(nodes.some((n) => n.badge) ? 14 : 0);
	const sized = $derived(nodes.some((n) => n.width !== undefined));
	const wOf = (n: TreeNode | undefined) => n?.width ?? NW;
	/** Center x and depth per node, from the slot layout (equal widths) or the sized one. */
	const centers = $derived.by(() => {
		const out = new Map<string | number, { x: number; depth: number }>();
		if (sized) {
			for (const [id, p] of layoutTreeSized(nodes, wOf, slotGap)) out.set(id, { x: 1 + p.x, depth: p.depth });
		} else {
			for (const [id, p] of layoutTree(nodes)) out.set(id, { x: 1 + p.x * (NW + slotGap) + NW / 2, depth: p.depth });
		}
		return out;
	});
	const byId = $derived(new Map(nodes.map((n) => [n.id, n])));
	const depth = $derived(Math.max(0, ...[...centers.values()].map((p) => p.depth)));
	const width = $derived(Math.max(NW + 2, ...[...centers.entries()].map(([id, p]) => p.x + wOf(byId.get(id)) / 2 + 1)));
	const height = $derived(titleH + badgeH + depth * levelHeight + NH + 4);
	const px = (id: string | number) => centers.get(id)?.x ?? 1 + NW / 2;
	const py = (id: string | number) => titleH + badgeH + 1 + (centers.get(id)?.depth ?? 0) * levelHeight;
	const svgStyle = $derived(svgFit(width, minScale));
	const hasParent = (n: TreeNode) => n.parent !== undefined && n.parent !== null && byId.has(n.parent);

	/** Tree edge parent -> child; with `dir` it stops HEAD short of the node the arrow points at. */
	function treeEdge(n: TreeNode) {
		const p = n.parent as string | number;
		const x1 = px(p);
		const y1 = py(p) + NH;
		const x2 = px(n.id);
		const y2 = py(n.id);
		if (dir === 'up') return `M${x2} ${y2} C${x2} ${y2 - 24} ${x1} ${y1 + 24} ${x1} ${y1 + HEAD}`;
		if (dir === 'down') return `M${x1} ${y1} C${x1} ${y1 + 24} ${x2} ${y2 - 24} ${x2} ${y2 - HEAD}`;
		return `M${x1} ${y1} C${x1} ${y1 + 24} ${x2} ${y2 - 24} ${x2} ${y2}`;
	}

	/** Curve between two node borders: same level arcs over the top, otherwise leaves/enters through the facing sides. */
	function curve(a: string | number, b: string | number) {
		const ax = px(a);
		const bx = px(b);
		const ay = py(a);
		const by = py(b);
		if (Math.abs(ay - by) < 1) {
			const lift = Math.max(26, Math.abs(bx - ax) * 0.22);
			const y = ay;
			return `M${ax} ${y} C${ax} ${y - lift} ${bx} ${y - lift} ${bx} ${y - HEAD}`;
		}
		const up = by < ay;
		const half = wOf(byId.get(a)) / 2;
		// leave from the side facing the target so the line does not cross the node itself
		const sx = ax + (bx < ax ? -half : half);
		const sy = ay + NH / 2;
		const ex = bx;
		const ey = up ? by + NH + HEAD : by - HEAD;
		return `M${sx} ${sy} C${sx + (bx < ax ? -24 : 24)} ${sy} ${ex} ${up ? ey + 30 : ey - 30} ${ex} ${ey}`;
	}
</script>

{#snippet drawing()}
<svg class="cpv-svg" viewBox={`0 0 ${width} ${height}`} style={svgStyle} role="img" aria-label={title ?? label ?? caption ?? nodes.map((n) => n.label).join(', ')}>
	<ArrowMarkers {uid} prefix="cpv-tree" size={HEAD} />
	{#if title}<text class="cpv-title" x="1" y="12">{title}</text>{/if}

	{#each nodes as n (n.id)}
		{#if hasParent(n)}
			<path class="cpv-edge" data-mark={n.edgeMark} d={treeEdge(n)} marker-end={dir ? arrowUrl(uid, n.edgeMark, 'cpv-tree') : undefined} />
		{/if}
	{/each}

	{#each extraEdges as e, k (k)}
		{#if byId.has(e.from) && byId.has(e.to)}
			<path class="cpv-edge dashed" data-mark={e.mark ?? 'candidate'} d={curve(e.from, e.to)} marker-end={arrowUrl(uid, e.mark ?? 'candidate', 'cpv-tree')} />
		{/if}
	{/each}

	{#each nodes as n (n.id)}
		{#if n.edgeLabel !== undefined && hasParent(n)}
			{@const lx = (px(n.parent as string | number) + px(n.id)) / 2}
			{@const ly = (py(n.parent as string | number) + NH + py(n.id)) / 2}
			{@const w = 10 + String(n.edgeLabel).length * 7}
			<g data-mark={n.edgeMark === 'muted' ? 'muted' : undefined}>
				<rect class="cpv-edge-label-bg" x={lx - w / 2} y={ly - 9} width={w} height="18" rx="5" />
				<text class="cpv-edge-label" x={lx} y={ly + 4} text-anchor="middle">{n.edgeLabel}</text>
			</g>
		{/if}
	{/each}

	{#each nodes as n (n.id)}
		{@const nw = wOf(n)}
		<g data-mark={n.mark}>
			<rect class="cpv-shape" x={px(n.id) - nw / 2} y={py(n.id)} width={nw} height={NH} rx="9" />
			<text class="cpv-text" x={px(n.id)} y={py(n.id) + (n.sub ? 18 : NH / 2 + 5)} text-anchor="middle">{n.label}</text>
			{#if n.sub}<text class="cpv-sub" x={px(n.id)} y={py(n.id) + 34} text-anchor="middle">{n.sub}</text>{/if}
		</g>
		{#if n.badge}
			{@const bw = 12 + n.badge.length * 7}
			<rect class="cpv-edge-label-bg" x={px(n.id) + nw / 2 - bw + 6} y={py(n.id) - 13} width={bw} height="16" rx="8" />
			<text class="cpv-pointer" x={px(n.id) + nw / 2 - bw / 2 + 6} y={py(n.id) - 1} text-anchor="middle">{n.badge}</text>
		{/if}
	{/each}
</svg>
{/snippet}

{#snippet body()}
	{#if minScale === 0}
		{@render drawing()}
	{:else}
		<div class="cpv-scroll" class:cpv-fit={!minScale} use:scrollRegion>{@render drawing()}</div>
	{/if}
{/snippet}

{#if caption}
	<figure class="cpv-kit-figure">{@render body()}<figcaption>{caption}</figcaption></figure>
{:else}
	{@render body()}
{/if}
