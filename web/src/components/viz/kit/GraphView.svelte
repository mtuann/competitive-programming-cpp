<script lang="ts">
	import { markStroke, type Mark } from './marks';
	import { edgeBends } from './layout';

	interface GNode {
		id: string | number;
		label: string | number;
		/** Position in [0, 1] x [0, 1]; use kit/layout.ts helpers or hand-place small examples. */
		x: number;
		y: number;
		/** Small text under the node (e.g. "d=3", "tin 2 / low 1"). */
		sub?: string;
		mark?: Mark;
	}

	interface GEdge {
		from: string | number;
		to: string | number;
		/** Text on the edge (weight, "flow/cap", character). */
		label?: string;
		mark?: Mark;
		dashed?: boolean;
		/** Bend this edge (useful for a pair u->v / v->u). Positive bends to the left of the direction. */
		bend?: number;
	}

	interface Props {
		nodes: GNode[];
		edges: GEdge[];
		directed?: boolean;
		title?: string;
		/** Drawing size before scaling (the SVG scales down to fit narrow screens). */
		width?: number;
		height?: number;
		radius?: number;
		/**
		 * Compute `bend` for edges that do not set one (kit/layout.ts `edgeBends`): antiparallel pairs
		 * split, edges that would cross a node curve around it.
		 */
		autoBend?: boolean;
	}

	let { nodes, edges, directed = false, title, width = 560, height = 300, radius = 20, autoBend = false }: Props = $props();

	const PAD = $derived(radius + 8);
	const titleH = $derived(title ? 20 : 0);
	const subH = $derived(nodes.some((n) => n.sub) ? 16 : 0);
	const totalH = $derived(height + titleH + subH);
	const X = (n: GNode) => PAD + n.x * (width - 2 * PAD);
	const Y = (n: GNode) => titleH + PAD + n.y * (height - 2 * PAD);
	const byId = $derived(new Map(nodes.map((n) => [n.id, n])));
	const MARKS: (Mark | 'none')[] = ['none', 'active', 'visited', 'done', 'candidate', 'bad', 'muted', 'range'];
	const uid = $props.id();
	const autoBends = $derived.by(() => {
		if (!autoBend) return [];
		const index = new Map(nodes.map((n, i) => [n.id, i]));
		const known = edges.filter((e) => index.has(e.from) && index.has(e.to));
		const bends = edgeBends(
			known.map((e) => ({ from: index.get(e.from)!, to: index.get(e.to)! })),
			nodes,
			{ directed, width, height, radius },
		);
		return edges.map((e) => (known.includes(e) ? bends[known.indexOf(e)] : 0));
	});
	/** Arrow head length in drawing units; the same for thin and thick (marked) edges. */
	const HEAD = 10;

	function geometry(e: GEdge) {
		const a = byId.get(e.from)!;
		const b = byId.get(e.to)!;
		const x1 = X(a);
		const y1 = Y(a);
		const x2 = X(b);
		const y2 = Y(b);
		const dx = x2 - x1;
		const dy = y2 - y1;
		const len = Math.hypot(dx, dy) || 1;
		const nx = -dy / len;
		const ny = dx / len;
		const bend = e.bend ?? autoBends[edges.indexOf(e)] ?? 0;
		const mx = (x1 + x2) / 2 + nx * bend;
		const my = (y1 + y2) / 2 + ny * bend;
		// trim the ends so arrows stop at the node border
		const trim = (px: number, py: number, qx: number, qy: number, r: number) => {
			const l = Math.hypot(qx - px, qy - py) || 1;
			return [px + ((qx - px) * r) / l, py + ((qy - py) * r) / l];
		};
		const [sx, sy] = trim(x1, y1, mx, my, radius);
		const [ex, ey] = trim(x2, y2, mx, my, radius + (directed ? HEAD : 0));
		const path = bend ? `M${sx} ${sy} Q${mx} ${my} ${ex} ${ey}` : `M${sx} ${sy} L${ex} ${ey}`;
		const lx = bend ? (sx + 2 * mx + ex) / 4 : (sx + ex) / 2;
		const ly = bend ? (sy + 2 * my + ey) / 4 : (sy + ey) / 2;
		return { path, lx, ly };
	}
</script>

<svg class="cpv-svg" viewBox={`0 0 ${width} ${totalH}`} style={`max-width:${width}px`} role="img" aria-label={title ?? 'graph'}>
	<defs>
		{#each MARKS as m}
			<marker id={`cpv-arrow-${uid}-${m}`} viewBox="0 0 10 10" refX="0" refY="5" markerUnits="userSpaceOnUse" markerWidth={HEAD} markerHeight={HEAD} orient="auto">
				<path d="M0 1 L10 5 L0 9 z" fill={markStroke[m]} />
			</marker>
		{/each}
	</defs>
	{#if title}<text class="cpv-title" x="1" y="12">{title}</text>{/if}

	{#each edges as e, k (k)}
		{#if byId.has(e.from) && byId.has(e.to)}
			{@const g = geometry(e)}
			<path
				class="cpv-edge"
				class:dashed={e.dashed}
				data-mark={e.mark}
				d={g.path}
				marker-end={directed ? `url(#cpv-arrow-${uid}-${e.mark ?? 'none'})` : undefined}
			/>
		{/if}
	{/each}

	{#each edges as e, k (k)}
		{#if e.label !== undefined && byId.has(e.from) && byId.has(e.to)}
			{@const g = geometry(e)}
			{@const w = 10 + String(e.label).length * 7}
			<g data-mark={e.mark === 'muted' ? 'muted' : undefined}>
				<rect class="cpv-edge-label-bg" x={g.lx - w / 2} y={g.ly - 9} width={w} height="18" rx="5" />
				<text class="cpv-edge-label" x={g.lx} y={g.ly + 4} text-anchor="middle">{e.label}</text>
			</g>
		{/if}
	{/each}

	{#each nodes as n (n.id)}
		<g data-mark={n.mark}>
			<circle class="cpv-shape" cx={X(n)} cy={Y(n)} r={radius} />
			<text class="cpv-text" x={X(n)} y={Y(n) + 5} text-anchor="middle">{n.label}</text>
			{#if n.sub}<text class="cpv-sub" x={X(n)} y={Y(n) + radius + 13} text-anchor="middle" style="fill: var(--sl-color-gray-2); paint-order: stroke; stroke: var(--sl-color-bg); stroke-width: 4px; stroke-linejoin: round">{n.sub}</text>{/if}
		</g>
	{/each}
</svg>
