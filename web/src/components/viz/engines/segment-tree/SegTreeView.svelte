<script lang="ts">
	/**
	 * Draws one StFrame: the tree (node value, interval sub-label, id or pointer above-left, lazy tag
	 * above-right) with its leaves over a kit ArrayStrip of the array, then the accumulator and call-stack
	 * chips, counters and a legend. Pure function of its props: renders on the server without JS.
	 * The tree and the strip share one scroll wrapper and one scale, so the columns stay aligned.
	 */
	import { svgFit } from '../../kit/fit';
	import '../../kit/kit.css';
	import ArrayStrip from '../../kit/ArrayStrip.svelte';
	import Chips from '../../kit/Chips.svelte';
	import Legend from '../../kit/Legend.svelte';
	import Panels from '../../kit/Panels.svelte';
	import Stats from '../../kit/Stats.svelte';
	import type { Lang } from '../../kit/types';
	import { stLabels } from './labels';
	import { NODE_H, intervalText, layoutShape, type StFrame } from './types';
	import { scrollRegion } from '../../kit/scroll-region';

	interface Props {
		frame: StFrame;
		lang?: Lang;
		/** Below this scale the drawing scrolls sideways instead of shrinking (keeps 14px text ≥ 11px). */
		minScale?: number;
	}
	let { frame, lang = 'en', minScale = 0.8 }: Props = $props();

	const t = $derived(stLabels[lang]);
	const style = $derived(frame.interval ?? 'half');
	const L = $derived(layoutShape(frame.shape, frame.values, frame.array.values, style));
	const nodes = $derived(frame.shape.nodes);
	const box = (id: number) => L.boxes.get(id)!;
	const aria = $derived(`${t.figure}: ${frame.array.values.join(' ')}`);
</script>

<div class="cpv-stack st">
	<div class="cpv-scroll" use:scrollRegion>
		<div class="st-pic cpv-fitbox" style={svgFit(L.width, minScale)}>
			<svg class="cpv-svg" viewBox={`0 0 ${L.width} ${L.height}`} role="img" aria-label={aria}>
				{#if frame.title}<text class="cpv-title" x="1" y="12">{frame.title}</text>{/if}

				{#each nodes as x (x.id)}
					{#if x.parent !== null}
						{@const p = box(x.parent)}
						{@const c = box(x.id)}
						<path
							class="cpv-edge"
							data-mark={frame.edgeMarks?.[x.id]}
							d={`M${p.x} ${p.y + NODE_H} C${p.x} ${p.y + NODE_H + 14} ${c.x} ${c.y - 14} ${c.x} ${c.y}`}
						/>
					{/if}
				{/each}

				{#each nodes as x (x.id)}
					{@const b = box(x.id)}
					{@const v = frame.values[x.id]}
					{@const ptr = frame.pointers?.[x.id]}
					{@const tag = frame.tags?.[x.id]}
					<g data-mark={frame.marks?.[x.id]}>
						<rect class="cpv-shape" class:pending={v === undefined} x={b.x - b.w / 2} y={b.y} width={b.w} height={NODE_H} rx="8" />
						{#if v !== undefined}<text class="cpv-text" x={b.x} y={b.y + 18} text-anchor="middle">{v}</text>{/if}
						<text class="cpv-sub" x={b.x} y={b.y + (v === undefined ? 24 : 33)} text-anchor="middle">{intervalText(x, style, frame.shape.base ?? 0)}</text>
					</g>
					{#if ptr}
						<g class="st-ptr" data-mark={ptr.mark}><text class="cpv-pointer" x={b.x - b.w / 2 + 1} y={b.y - 4}>{ptr.text}</text></g>
					{:else}
						<text class="cpv-sub st-id" x={b.x - b.w / 2 + 2} y={b.y - 4}>{x.id}</text>
					{/if}
					{#if tag}
						{@const bw = 10 + tag.text.length * 7}
						<g class="st-tag" data-mark={tag.mark}>
							<rect class="cpv-edge-label-bg" x={b.x + b.w / 2 - bw + 6} y={b.y - 13} width={bw} height="16" rx="8" />
							<text class="cpv-pointer" x={b.x + b.w / 2 - bw / 2 + 6} y={b.y - 1} text-anchor="middle">{tag.text}</text>
						</g>
					{/if}
				{/each}
			</svg>
			<div class="st-strip" style={`width:${(100 * L.stripWidth) / L.width}%`}>
				<ArrayStrip
					title={frame.array.title ?? t.array}
					values={frame.array.values}
					marks={frame.array.marks}
					bracket={frame.array.bracket ? [frame.array.bracket.from, frame.array.bracket.to] : null}
					bracketLabel={frame.array.bracket?.label ?? ''}
					pointers={frame.array.pointers}
					cellWidth={L.cellW}
					indexBase={frame.shape.base ?? 0}
					minScale={0}
				/>
			</div>
		</div>
	</div>

	{#if frame.acc || frame.stack}
		<div class="cpv-row st-chips">
			{#if frame.acc}<Chips title={frame.acc.title} items={frame.acc.items} empty={t.empty} />{/if}
			{#if frame.stack}<Chips title={frame.stack.title} items={frame.stack.items} empty={t.empty} ends={[t.bottom, t.top]} />{/if}
		</div>
	{/if}
	{#if frame.panels?.length}<Panels panels={frame.panels} {lang} />{/if}
	{#if frame.stats?.length}<Stats items={frame.stats} />{/if}
	{#if frame.legend?.length}<Legend {lang} items={frame.legend} />{/if}
</div>

<style>
	.st {
		font-variant-ligatures: none;
	}
	.st-pic {
		margin: 0;
	}
	.st-pic > :global(*) {
		margin: 0;
	}
	.st-strip {
		margin-top: 0.15rem;
	}
	.st-chips {
		align-items: flex-start;
	}
	.st-chips > :global(*) {
		flex: 1 1 14rem;
		min-width: 0;
	}
	.pending {
		fill: none;
		stroke-dasharray: 4 3;
		filter: none;
	}
	.st-id {
		font-size: 12px;
		/* the edges of the tree run behind some numbers */
		paint-order: stroke;
		stroke: var(--cp-viz-bg);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	.st-ptr[data-mark] .cpv-pointer {
		fill: var(--cp-mark-ink); /* text: the 4.5:1 ink of the mark (theme.css) */
	}
	.st-tag[data-mark] rect {
		stroke: var(--cp-mark-color);
		stroke-width: 1.6;
	}
	.st-tag[data-mark] .cpv-pointer {
		fill: var(--cp-mark-ink);
	}
</style>
