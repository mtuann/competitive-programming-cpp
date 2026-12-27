<script lang="ts">
	/**
	 * The de Bruijn graph of (n-1)-bit states for n = 2, 3, 4, hand-placed, with loops (kit/GraphView draws no loops).
	 * Each edge is labeled with its n-bit word. Pure render; marks as in kit/marks.ts.
	 */
	import { scrollRegion } from '../kit/scroll-region';
	import { svgFit } from '../kit/fit';
	import '../kit/kit.css';
	import ArrowMarkers from '../kit/ArrowMarkers.svelte';
	import { arrowUrl } from '../kit/arrows';
	import type { Mark } from '../kit/marks';
	import { bits, type DBEdge } from './debruijn';

	interface Props {
		n: number;
		edges: DBEdge[];
		nodeMarks?: (Mark | undefined)[];
		subs?: string[];
		title?: string;
	}
	let { n, edges, nodeMarks = [], subs = [], title }: Props = $props();
	const uid = $props.id();

	const W = 480;
	const R = 19;
	/** positions in drawing units and the outward direction of each state's loop */
	const LAYOUT: Record<number, { x: number; y: number }[]> = {
		2: [
			{ x: 150, y: 120 },
			{ x: 330, y: 120 },
		],
		3: [
			{ x: 90, y: 150 },
			{ x: 240, y: 50 },
			{ x: 240, y: 250 },
			{ x: 390, y: 150 },
		],
		4: [
			{ x: 75, y: 160 },
			{ x: 150, y: 50 },
			{ x: 240, y: 120 },
			{ x: 330, y: 50 },
			{ x: 150, y: 270 },
			{ x: 240, y: 200 },
			{ x: 330, y: 270 },
			{ x: 405, y: 160 },
		],
	};
	const H = $derived(n === 2 ? 240 : 310);
	const titleH = $derived(title ? 20 : 0);
	const pos = $derived(LAYOUT[n] ?? LAYOUT[3]);
	const S = $derived(pos.length);

	function geometry(e: DBEdge) {
		const a = pos[e.u];
		const b = pos[e.v];
		if (e.u === e.v) {
			// loop on the outer side: state 0 to the left, the last state to the right
			const dir = e.u === 0 ? -1 : 1;
			const t = 0.55;
			const sx = a.x + dir * R * Math.cos(t);
			const sy = a.y - R * Math.sin(t);
			const ex = a.x + dir * R * Math.cos(t);
			const ey = a.y + R * Math.sin(t);
			const far = 62;
			const path = `M${sx} ${sy} C${a.x + dir * far} ${a.y - 40} ${a.x + dir * far} ${a.y + 40} ${ex} ${ey}`;
			return { path, lx: a.x + dir * (far - 12), ly: a.y };
		}
		const anti = edges.some((f) => f.u === e.v && f.v === e.u);
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const len = Math.hypot(dx, dy) || 1;
		const nx = -dy / len;
		const ny = dx / len;
		const bend = anti ? 26 : 0;
		const mx = (a.x + b.x) / 2 + nx * bend;
		const my = (a.y + b.y) / 2 + ny * bend;
		const trim = (px: number, py: number, qx: number, qy: number) => {
			const l = Math.hypot(qx - px, qy - py) || 1;
			return [px + ((qx - px) * R) / l, py + ((qy - py) * R) / l];
		};
		const [sx, sy] = trim(a.x, a.y, mx, my);
		const [ex, ey] = trim(b.x, b.y, mx, my);
		const path = bend ? `M${sx} ${sy} Q${mx} ${my} ${ex} ${ey}` : `M${sx} ${sy} L${ex} ${ey}`;
		const lx = bend ? (sx + 2 * mx + ex) / 4 : (sx + ex) / 2;
		const ly = bend ? (sy + 2 * my + ey) / 4 : (sy + ey) / 2;
		return { path, lx, ly };
	}
</script>

<div class="cpv-scroll cpv-fit" use:scrollRegion>
<svg class="cpv-svg" viewBox={`0 ${-titleH} ${W} ${H + titleH}`} style={svgFit(W)} role="img" aria-label={title ?? 'de Bruijn graph'}>
	<ArrowMarkers {uid} prefix="db-arrow" size={9} refX={10} />
	{#if title}<text class="cpv-title" x="1" y={-titleH + 12}>{title}</text>{/if}
	{#each edges as e, i (i)}
		<path class="cpv-edge" data-mark={e.mark} d={geometry(e).path} marker-end={arrowUrl(uid, e.mark, 'db-arrow')} />
	{/each}
	{#each edges as e, i (i)}
		{@const g = geometry(e)}
		{@const w = 8 + e.word.length * 7.5}
		<g data-mark={e.mark === 'muted' ? 'muted' : undefined}>
			<rect class="cpv-edge-label-bg" x={g.lx - w / 2} y={g.ly - 9} width={w} height="17" rx="5" />
			<text class="cpv-edge-label" x={g.lx} y={g.ly + 4} text-anchor="middle">{e.word}</text>
		</g>
	{/each}
	{#each pos.slice(0, S) as p, u (u)}
		<g data-mark={nodeMarks[u]}>
			<circle class="cpv-shape" cx={p.x} cy={p.y} r={R} />
			<text class="cpv-text" x={p.x} y={p.y + 5} text-anchor="middle">{bits(u, n - 1)}</text>
			{#if subs[u]}<text class="cpv-sub" x={p.x} y={p.y + R + 13} text-anchor="middle" style="fill: var(--sl-color-gray-2); paint-order: stroke; stroke: var(--sl-color-bg); stroke-width: 4px; stroke-linejoin: round">{subs[u]}</text>{/if}
		</g>
	{/each}
</svg>
</div>
