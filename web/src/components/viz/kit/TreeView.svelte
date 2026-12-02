<script lang="ts">
	import type { Mark } from './marks';
	import { layoutTree } from './layout';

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
	}

	interface ExtraEdge {
		from: string | number;
		to: string | number;
		mark?: Mark;
		label?: string;
	}

	interface Props {
		nodes: TreeNode[];
		/** Non-tree edges drawn as dashed curves (e.g. suffix / failure links). */
		extraEdges?: ExtraEdge[];
		title?: string;
		/** Node box width; grows automatically with the longest label. */
		nodeWidth?: number;
	}

	let { nodes, extraEdges = [], title, nodeWidth }: Props = $props();

	const SLOT_GAP = 10;
	/** Arrow head length: curves stop this far before the target border so the tip lands on it. */
	const HEAD = 10;
	const LEVEL = 74;
	const longest = $derived(Math.max(1, ...nodes.map((n) => Math.max(String(n.label).length, (n.sub ?? '').length * 0.75))));
	const NW = $derived(nodeWidth ?? Math.max(44, 16 + longest * 9));
	const NH = $derived(nodes.some((n) => n.sub) ? 44 : 34);
	const titleH = $derived(title ? 20 : 0);
	const badgeH = $derived(nodes.some((n) => n.badge) ? 14 : 0);
	const placed = $derived(layoutTree(nodes));
	const slots = $derived(Math.max(1, ...[...placed.values()].map((p) => p.x + 1)));
	const depth = $derived(Math.max(0, ...[...placed.values()].map((p) => p.depth)));
	const width = $derived(slots * (NW + SLOT_GAP) - SLOT_GAP + 2);
	const height = $derived(titleH + badgeH + depth * LEVEL + NH + 4);
	const px = (id: string | number) => 1 + (placed.get(id)?.x ?? 0) * (NW + SLOT_GAP) + NW / 2;
	const py = (id: string | number) => titleH + badgeH + 1 + (placed.get(id)?.depth ?? 0) * LEVEL;
	const byId = $derived(new Map(nodes.map((n) => [n.id, n])));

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
		// leave from the side facing the target so the line does not cross the node itself
		const sx = ax + (bx < ax ? -NW / 2 : bx > ax ? NW / 2 : NW / 2);
		const sy = ay + NH / 2;
		const ex = bx;
		const ey = up ? by + NH + HEAD : by - HEAD;
		return `M${sx} ${sy} C${sx + (bx < ax ? -24 : 24)} ${sy} ${ex} ${up ? ey + 30 : ey - 30} ${ex} ${ey}`;
	}
</script>

<svg class="cpv-svg" viewBox={`0 0 ${width} ${height}`} style={`max-width:${width}px`} role="img" aria-label={title ?? 'tree'}>
	<defs>
		<marker id="cpv-tree-arrow" viewBox="0 0 10 10" refX="0" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto">
			<path d="M0 1 L10 5 L0 9 z" fill="var(--cp-mark-candidate)" />
		</marker>
	</defs>
	{#if title}<text class="cpv-title" x="1" y="12">{title}</text>{/if}

	{#each nodes as n (n.id)}
		{#if n.parent !== undefined && n.parent !== null && byId.has(n.parent)}
			<path
				class="cpv-edge"
				data-mark={n.edgeMark}
				d={`M${px(n.parent)} ${py(n.parent) + NH} C${px(n.parent)} ${py(n.parent) + NH + 24} ${px(n.id)} ${py(n.id) - 24} ${px(n.id)} ${py(n.id)}`}
			/>
		{/if}
	{/each}

	{#each extraEdges as e, k (k)}
		{#if byId.has(e.from) && byId.has(e.to)}
			<path class="cpv-edge dashed" data-mark={e.mark ?? 'candidate'} d={curve(e.from, e.to)} marker-end="url(#cpv-tree-arrow)" />
		{/if}
	{/each}

	{#each nodes as n (n.id)}
		<g data-mark={n.mark}>
			<rect class="cpv-shape" x={px(n.id) - NW / 2} y={py(n.id)} width={NW} height={NH} rx="9" />
			<text class="cpv-text" x={px(n.id)} y={py(n.id) + (n.sub ? 18 : NH / 2 + 5)} text-anchor="middle">{n.label}</text>
			{#if n.sub}<text class="cpv-sub" x={px(n.id)} y={py(n.id) + 34} text-anchor="middle">{n.sub}</text>{/if}
		</g>
		{#if n.badge}
			{@const bw = 12 + n.badge.length * 7}
			<rect class="cpv-edge-label-bg" x={px(n.id) + NW / 2 - bw + 6} y={py(n.id) - 13} width={bw} height="16" rx="8" />
			<text class="cpv-pointer" x={px(n.id) + NW / 2 - bw / 2 + 6} y={py(n.id) - 1} text-anchor="middle">{n.badge}</text>
		{/if}
	{/each}
</svg>
