<script lang="ts">
	/**
	 * Draws one TlFrame. The axis width follows the container (bind:clientWidth); on the server it
	 * uses a 460 px default, so it also renders without JS (used directly, the axis then stays at the
	 * 460 px layout and there is no figure frame or caption; pages normally use TimelineFrame).
	 */
	import { scrollRegion } from '../../kit/scroll-region';
	import { svgFit } from '../../kit/fit';
	import '../../kit/kit.css';
	import Legend from '../../kit/Legend.svelte';
	import type { Lang } from '../../kit/types';
	import Chips from '../../kit/Chips.svelte';
	import Stats from '../../kit/Stats.svelte';
	import { tlLabels } from './labels';
	import { domainOf, eventStacks, tickStep, type TlFrame } from './types';

	interface Props {
		frame: TlFrame;
		lang?: Lang;
		/** Note column width; overrides `frame.noteWidth` (see TlFrame). */
		noteWidth?: number | 'auto';
	}
	let { frame, lang = 'en', noteWidth }: Props = $props();
	const t = $derived(tlLabels[lang]);

	let boxW = $state(460);
	const ROW = 28;
	const BAR = 18;
	const fmt = (a: number, b: number) => (frame.closed ? `[${a},${b}]` : `[${a},${b})`);
	const LABEL_W = $derived(Math.max(56, 12 + 7.2 * Math.max(0, ...frame.items.map((i) => `${i.id} ${fmt(i.from, i.to)}`.length))));
	const hasNotes = $derived(frame.items.some((i) => i.note) || !!frame.noteTitle);
	const noteW = $derived(noteWidth ?? frame.noteWidth);
	const RIGHT_W = $derived.by(() => {
		if (typeof noteW === 'number') return noteW;
		if (!hasNotes) return 10;
		if (noteW !== 'auto') return 34;
		const longest = Math.max(0, ...frame.items.map((i) => (i.note ?? '').length), (frame.noteTitle ?? '').length);
		return Math.max(34, 10 + 7.2 * longest);
	});
	const axisW = $derived(Math.min(Math.max(boxW - LABEL_W - RIGHT_W, 180), 620));
	const W = $derived(LABEL_W + axisW + RIGHT_W);

	const dom = $derived(domainOf(frame));
	const span = $derived(Math.max(dom[1] - dom[0], 1));
	const x = (v: number) => LABEL_W + ((v - dom[0]) / span) * axisW;
	const ticks = $derived.by(() => {
		const st = tickStep(span, axisW);
		const out: number[] = [];
		for (let v = Math.ceil(dom[0] / st) * st; v <= dom[1] + 1e-9; v += st) out.push(v);
		return out;
	});

	const stacks = $derived(eventStacks(frame.events ?? []));
	const lay = $derived.by(() => {
		let y = frame.title ? 18 : 0;
		const tickY = y + 10;
		const itemsTop = y + 18;
		y = itemsTop + frame.items.length * ROW;
		let eventsTop = -1;
		if (frame.events?.length) {
			eventsTop = y + 4;
			y = eventsTop + 16 + (Math.max(0, ...stacks) + 1) * 14;
		}
		let bandsTop = -1;
		if (frame.bands) {
			bandsTop = y + 6;
			y = bandsTop + 16 + BAR;
		}
		const linesEnd = y + 2;
		const nLabels = (frame.sweep ? 1 : 0) + (frame.markers?.length ?? 0);
		y += 6 + nLabels * 14;
		return { tickY, itemsTop, eventsTop, bandsTop, linesEnd, height: y + 2 };
	});
	const anchor = (px: number) => (px > LABEL_W + axisW - 40 ? 'end' : px < LABEL_W + 40 ? 'start' : 'middle');
	const aria = $derived(frame.items.map((i) => `${i.id} ${fmt(i.from, i.to)}`).join(', '));
</script>

<div class="cpv-stack">
	<div class="box cpv-scroll cpv-fit" bind:clientWidth={boxW} use:scrollRegion>
		<svg class="cpv-svg tl" viewBox={`0 0 ${W} ${lay.height}`} style={svgFit(W, undefined, 736)} role="img" aria-label={`${frame.title ?? t.figure}: ${aria}`}>
			{#if frame.title}<text class="cpv-title" x="0" y="12">{frame.title}</text>{/if}
			{#each ticks as v (v)}
				<line class="grid" x1={x(v)} x2={x(v)} y1={lay.itemsTop - 6} y2={lay.linesEnd} />
				<text class="cpv-sub" x={x(v)} y={lay.tickY} text-anchor="middle">{v}</text>
			{/each}
			{#if frame.noteTitle}<text class="cpv-sub" x={W - 2} y={lay.tickY} text-anchor="end">{frame.noteTitle}</text>{/if}

			{#each frame.items as it, i (it.id)}
				{@const y = lay.itemsTop + i * ROW}
				{@const w = Math.max(x(it.to) - x(it.from), 3)}
				<text class="cpv-text label" class:dim={it.mark === 'muted'} class:cur={it.mark === 'active'} x="0" y={y + BAR / 2 + 5}>{it.id} {fmt(it.from, it.to)}</text>
				<g data-mark={it.mark}>
					<rect class="cpv-shape bar" x={x(it.from)} {y} width={w} height={BAR} rx="4" />
					{#if w >= 16}<text class="cpv-text in" x={x(it.from) + w / 2} y={y + BAR / 2 + 4.5} text-anchor="middle">{it.id}</text>{/if}
				</g>
				{#if it.underline}
					<g data-mark={it.underline}><rect class="cpv-shape" x={x(it.from)} y={y + BAR + 3} width={w} height="4" rx="2" style="filter:none" /></g>
				{/if}
				{#if it.note}
					<text class="cpv-text note" data-note={it.noteMark} x={W - 2} y={y + BAR / 2 + 5} text-anchor="end">{it.note}</text>
				{/if}
			{/each}

			{#if frame.events?.length}
				<text class="cpv-title" x="0" y={lay.eventsTop + 10}>{frame.eventsTitle ?? t.events}</text>
				{#each frame.events as e, k (k)}
					{@const ex = x(e.at)}
					{@const ey = lay.eventsTop + 16 + stacks[k] * 14}
					<g data-mark={e.mark}>
						<path class="cpv-shape" style="filter:none" d={e.kind === 'start' ? `M${ex} ${ey} l5 9 h-10 z` : `M${ex} ${ey + 9} l5 -9 h-10 z`} />
					</g>
					{#if e.item}<text class="cpv-sub ev" class:dim={e.mark === 'muted'} x={ex > W - 24 ? ex - 7 : ex + 7} y={ey + 8.5} text-anchor={ex > W - 24 ? 'end' : 'start'}>{e.item}{e.kind === 'start' ? '+' : '−'}</text>{/if}
				{/each}
			{/if}

			{#if frame.bands}
				<text class="cpv-title" x="0" y={lay.bandsTop + 10}>{frame.bandsTitle ?? t.result}</text>
				{#each frame.bands as b, k (k)}
					{@const w = Math.max(x(b.to) - x(b.from), 3)}
					<g data-mark={b.mark ?? 'done'}>
						<rect class="cpv-shape" x={x(b.from)} y={lay.bandsTop + 14} width={w} height={BAR} rx="4" />
						{#if b.label && w >= 7 * b.label.length + 6}<text class="cpv-text in" x={x(b.from) + w / 2} y={lay.bandsTop + 14 + BAR / 2 + 4.5} text-anchor="middle">{b.label}</text>{/if}
					</g>
				{/each}
			{/if}

			{#each frame.markers ?? [] as m, k (k)}
				{@const mx = x(m.at)}
				<g class="mk" data-mark={m.mark}>
					<line class="cpv-pointer-line" x1={mx} x2={mx} y1={lay.itemsTop - 6} y2={lay.linesEnd} stroke-dasharray="4 3" />
					<text class="cpv-pointer" x={mx} y={lay.linesEnd + 14 + k * 14} text-anchor={anchor(mx)}>{m.label}</text>
				</g>
			{/each}
			{#if frame.sweep}
				{@const sx = x(frame.sweep.at)}
				{@const k = frame.markers?.length ?? 0}
				<g class="sweep" data-mark={frame.sweep.mark ?? 'active'}>
					<line x1={sx} x2={sx} y1={lay.itemsTop - 8} y2={lay.linesEnd} />
					<text class="cpv-pointer" x={sx} y={lay.linesEnd + 14 + k * 14} text-anchor={anchor(sx)}>{frame.sweep.label}</text>
				</g>
			{/if}
		</svg>
	</div>

	{#if frame.panels?.length}
		<div class="cpv-row">
			{#each frame.panels as panel, k (k)}<Chips {...panel} />{/each}
		</div>
	{/if}
	{#if frame.stats?.length}<Stats items={frame.stats} />{/if}
	{#if frame.legend?.length}<Legend {lang} items={frame.legend} />{/if}
</div>

<style>
	.box {
		max-width: 46rem;
		min-width: 0;
	}
	.tl {
		font-variant-ligatures: none;
	}
	.grid {
		stroke: var(--cp-viz-border);
		stroke-width: 1;
	}
	.label {
		font-size: 12px;
		font-weight: 500;
	}
	.label.cur {
		font-weight: 700;
	}
	.in {
		font-size: 12px;
	}
	.ev {
		font-size: 12px;
	}
	.dim {
		opacity: var(--cp-mark-muted-opacity);
	}
	.note {
		font-size: 12px;
	}
	/* note text: the -ink tokens (theme.css), 4.5:1 where the mark fills are not (amber on light) */
	.note[data-note='done'] {
		fill: var(--cp-mark-done-ink);
	}
	.note[data-note='bad'] {
		fill: var(--cp-mark-bad-ink);
	}
	.note[data-note='active'] {
		fill: var(--cp-mark-active-ink);
	}
	[data-mark='active'] {
		--tl-c: var(--cp-viz-active);
	}
	[data-mark='visited'] {
		--tl-c: var(--cp-viz-visited);
	}
	[data-mark='done'] {
		--tl-c: var(--cp-mark-done);
	}
	[data-mark='candidate'] {
		--tl-c: var(--cp-mark-candidate);
	}
	[data-mark='bad'] {
		--tl-c: var(--cp-mark-bad);
	}
	.sweep line {
		stroke: var(--tl-c, var(--cp-viz-active));
		stroke-width: 2.5;
	}
	.sweep .cpv-pointer,
	.mk .cpv-pointer {
		fill: var(--tl-c, var(--sl-color-accent-high));
	}
	.mk .cpv-pointer-line {
		stroke: var(--tl-c, var(--sl-color-accent-high));
	}
</style>
