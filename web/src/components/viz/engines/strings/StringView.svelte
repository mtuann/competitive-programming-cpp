<script lang="ts">
	/**
	 * Draws one StrFrame: aligned rows (text, a pattern sliding under it, pi / z / hash rows) in ONE svg so
	 * the columns line up, with a tinted window / Z-box, stacked brackets, fall-back arcs, a shift arrow,
	 * indices and pointers; then an optional trie (kit TreeView), panels, counters and a legend.
	 * Pure function of its props: renders on the server without JS.
	 */
	import { svgFit } from '../../kit/fit';
	import '../../kit/kit.css';
	import Legend from '../../kit/Legend.svelte';
	import Panels from '../../kit/Panels.svelte';
	import Stats from '../../kit/Stats.svelte';
	import TreeView from '../../kit/TreeView.svelte';
	import { markStroke } from '../../kit/marks';
	import type { Lang } from '../../kit/types';
	import { strLabels } from './labels';
	import { ARC_H, CELL_H, GAP, HEAD, LEVEL_H, layoutFrame, type RowLayout, type StrFrame } from './types';
	import { scrollRegion } from '../../kit/scroll-region';

	interface Props {
		frame: StrFrame;
		lang?: Lang;
		/** Below this scale the drawing scrolls sideways instead of shrinking (keeps 14px text ≥ 11px). */
		minScale?: number;
	}
	let { frame, lang = 'en', minScale = 0.8 }: Props = $props();

	const uid = $props.id();
	const t = $derived(strLabels[lang]);
	const L = $derived(layoutFrame(frame.rows));
	const W = $derived(L.cellW);
	const cx = (R: RowLayout, i: number) => L.x(R.off + i) + W / 2;

	function arcPath(R: RowLayout, from: number, to: number) {
		const xa = cx(R, from);
		const xb = cx(R, to);
		const yb = R.arcBase;
		const lift = Math.min(ARC_H - 6, 9 + 3 * Math.abs(to - from));
		const cy = yb - 2 * lift;
		const mx = (xa + xb) / 2;
		const len = Math.hypot(xb - mx, yb - cy) || 1;
		const ex = xb - ((xb - mx) / len) * HEAD;
		const ey = yb - ((yb - cy) / len) * HEAD;
		return { d: `M${xa} ${yb} Q${mx} ${cy} ${ex} ${ey}`, lx: mx, ly: yb - lift - 2 };
	}

	const aria = $derived(frame.rows.map((r) => `${r.title ?? ''}: ${r.values.map((v) => v ?? '_').join(' ')}`).join('; '));
	const trieWidth = $derived.by(() => {
		const nodes = frame.trie?.nodes ?? [];
		const parents = new Set(nodes.map((n) => n.parent));
		const leaves = Math.max(1, nodes.filter((n) => !parents.has(n.id)).length);
		return leaves * 64;
	});
</script>

<div class="cpv-stack str">
	{#if frame.rows.length}
		<div class="cpv-scroll" use:scrollRegion>
			<svg
				class="cpv-svg"
				viewBox={`0 0 ${L.width} ${L.height}`}
				style={svgFit(L.width, minScale)}
				role="img"
				aria-label={`${t.figure}. ${aria}`}
			>
				<defs>
					{#each Object.entries(markStroke) as [m, color] (m)}
						<marker id={`str-${uid}-${m}`} viewBox="0 0 10 10" refX="0" refY="5" markerUnits="userSpaceOnUse" markerWidth={HEAD} markerHeight={HEAD} orient="auto">
							<path d="M0 1 L10 5 L0 9 z" fill={color} />
						</marker>
					{/each}
				</defs>
				{#each L.rows as R, r (r)}
					{@const row = R.row}
					{#if row.title}<text class="cpv-title" x={L.pad} y={R.titleY}>{row.title}</text>{/if}

					{#if row.box}
						<g class="str-box" data-mark={row.box.mark ?? 'range'}>
							<rect x={L.x(R.off + row.box.from) - 2.5} y={R.cellsTop - 2.5} width={(row.box.to - row.box.from + 1) * (W + GAP) - GAP + 5} height={CELL_H + 5} rx="9" />
						</g>
					{/if}

					{#each R.brackets as b, k (k)}
						{@const x1 = L.x(R.off + b.from)}
						{@const x2 = L.x(R.off + b.to) + W}
						{@const base = R.bracketBase - b.level * LEVEL_H}
						<g class="str-mk" data-mark={b.mark}>
							<path class="cpv-bracket" d={`M${x1} ${base + 2} V${base - 5} H${x2} V${base + 2}`} />
							{#if b.label}<text class="cpv-pointer" x={(x1 + x2) / 2} y={base - 8} text-anchor="middle">{b.label}</text>{/if}
						</g>
					{/each}

					{#each row.arcs ?? [] as a, k (k)}
						{@const g = arcPath(R, a.from, a.to)}
						<g class="str-mk" data-mark={a.mark}>
							<path class="cpv-edge" data-mark={a.mark} d={g.d} marker-end={`url(#str-${uid}-${a.mark ?? 'none'})`} />
							{#if a.label}
								{@const lw = a.label.length * 6.6 + 6}
								<rect class="cpv-edge-label-bg" x={g.lx - lw / 2} y={g.ly - 10} width={lw} height="13" rx="4" />
								<text class="cpv-pointer" x={g.lx} y={g.ly} text-anchor="middle">{a.label}</text>
							{/if}
						</g>
					{/each}

					{#if row.shift && R.off > 0}
						{@const y = R.cellsTop + CELL_H / 2}
						{@const x1 = L.x(0) + 4}
						{@const x2 = L.x(R.off) - 3}
						<g class="str-mk str-shift" data-mark={row.shift.mark}>
							<path class="cpv-edge" data-mark={row.shift.mark} d={`M${x1} ${y} H${x2 - HEAD}`} marker-end={`url(#str-${uid}-${row.shift.mark ?? 'none'})`} />
							<text class="cpv-pointer" x={(x1 + x2) / 2} y={y - 6} text-anchor="middle">{row.shift.label}</text>
						</g>
					{/if}

					{#each row.values as v, i (i)}
						{@const sub = row.subs?.[i]}
						<g data-mark={row.marks?.[i]}>
							<rect class="cpv-shape" class:pending={v === null} x={L.x(R.off + i)} y={R.cellsTop} width={W} height={CELL_H} rx="6" />
							{#if v !== null}
								<text class="cpv-text" x={cx(R, i)} y={R.cellsTop + (sub !== undefined ? 16 : CELL_H / 2 + 5)} text-anchor="middle">{v}</text>
							{/if}
							{#if sub !== undefined}<text class="cpv-sub" x={cx(R, i)} y={R.cellsTop + 30} text-anchor="middle">{sub}</text>{/if}
						</g>
						{#if row.indexBase !== null}
							<text class="cpv-sub str-idx" x={cx(R, i)} y={R.indexY} text-anchor="middle">{i + (row.indexBase ?? 0)}</text>
						{/if}
					{/each}

					{#each row.pointers ?? [] as p, k (k)}
						{@const px = cx(R, p.at)}
						{@const y0 = R.pointerTop}
						<g class="str-mk" data-mark={p.mark}>
							{#if R.pointerRows[k] === 0}
								<path class="cpv-pointer-line" d={`M${px} ${y0 + 6} V${y0 + 11}`} />
								<path class="cpv-pointer-head" d={`M${px} ${y0} L${px + 4.5} ${y0 + 7} L${px - 4.5} ${y0 + 7} z`} />
							{/if}
							<text class="cpv-pointer" x={px} y={y0 + 22 + 13 * R.pointerRows[k]} text-anchor="middle">{p.label}</text>
						</g>
					{/each}
				{/each}
			</svg>
		</div>
	{/if}

	{#if frame.trie}
		<div class="cpv-scroll" use:scrollRegion>
			<div class="str-trie cpv-fitbox" style={svgFit(trieWidth, minScale, Math.max(trieWidth, 160))}>
				<TreeView title={frame.trie.title ?? t.trie} nodes={frame.trie.nodes} levelHeight={64} minScale={0} />
			</div>
		</div>
	{/if}
	{#if frame.panels?.length}<Panels panels={frame.panels} {lang} />{/if}
	{#if frame.stats?.length}<Stats items={frame.stats} />{/if}
	{#if frame.legend?.length}<Legend {lang} items={frame.legend} />{/if}
</div>

<style>
	.str {
		font-variant-ligatures: none;
	}
	.str-trie > :global(*) {
		margin: 0;
	}
	.pending {
		fill: none;
		stroke-dasharray: 4 3;
		filter: none;
	}
	.str-idx {
		font-size: 12px;
	}
	/* the mark's color (theme.css --cp-mark-color) for box tint, brackets, pointers and labels */
	.str-box rect {
		fill: color-mix(in srgb, var(--cp-mark-color, var(--sl-color-accent)) 14%, transparent);
		stroke: var(--cp-mark-color, var(--sl-color-accent));
		stroke-width: 1.4;
	}
	.str-mk[data-mark] .cpv-bracket {
		stroke: var(--cp-mark-color);
	}
	.str-mk[data-mark] .cpv-pointer {
		fill: var(--cp-mark-ink); /* text: the 4.5:1 ink of the mark (theme.css) */
	}
	.str-mk[data-mark] .cpv-pointer-head {
		fill: var(--cp-mark-color);
	}
	.str-mk[data-mark] .cpv-pointer-line {
		stroke: var(--cp-mark-color);
	}
	.str-shift .cpv-edge {
		stroke-dasharray: 4 3;
	}
</style>
