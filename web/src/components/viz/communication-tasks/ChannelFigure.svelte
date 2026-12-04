<script lang="ts">
	/**
	 * Overview figure (static, no client:): the two processes of a communication task and the one channel
	 * between them, with the layout of the Saveit message. Text and numbers come from figures.ts.
	 */
	import Figure from '../kit/stepper/Figure.svelte';
	import type { Lang } from '../kit/types';
	import { channelFigure } from './figures';
	let { lang = 'en' }: { lang?: Lang } = $props();
	const f = $derived(channelFigure(lang));
</script>

<Figure {lang} caption={f.caption}>
	<div class="ch" role="group" aria-label={f.caption}>
		<div class="proc">
			<strong>{f.enc.title}</strong>
			<span class="who">{f.enc.who}</span>
			<ul>{#each f.enc.sees as s (s)}<li>{s}</li>{/each}</ul>
			<span class="lost">{f.enc.lost}</span>
		</div>
		<div class="pipe">
			<span class="arrow" aria-hidden="true">⟶</span>
			<span>{f.pipe}</span>
		</div>
		<div class="proc">
			<strong>{f.dec.title}</strong>
			<span class="who">{f.dec.who}</span>
			<ul>{#each f.dec.sees as s (s)}<li>{s}</li>{/each}</ul>
			<span class="out">{f.dec.out}</span>
		</div>
	</div>
	<div class="msg">
		<span class="msg-title">{f.layoutTitle}</span>
		<div class="segs">
			{#each f.segments as seg (seg.label)}
				<span class="seg" data-kind={seg.kind}><b>{seg.label}</b><small>{seg.bits}</small></span>
			{/each}
		</div>
		<span class="total">{f.total}</span>
	</div>
</Figure>

<style>
	.ch {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		gap: 0.6rem;
		align-items: stretch;
		font-size: var(--sl-text-sm);
	}
	.proc {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.6rem 0.75rem;
		border: 1px solid var(--cp-viz-border);
		border-radius: var(--cp-radius);
		background: var(--sl-color-bg);
	}
	.proc ul {
		margin: 0;
		padding-left: 1.1rem;
	}
	.proc li {
		margin: 0;
	}
	.who {
		color: var(--sl-color-gray-3);
		font-size: var(--sl-text-xs);
	}
	.lost {
		color: var(--cp-mark-bad);
		font-size: var(--sl-text-xs);
	}
	.out {
		color: var(--cp-mark-done);
		font-size: var(--sl-text-xs);
	}
	.pipe {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		max-width: 9rem;
		text-align: center;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.arrow {
		font-size: 1.6rem;
		color: var(--cp-viz-active);
		line-height: 1;
	}
	.msg {
		display: grid;
		gap: 0.35rem;
		margin-top: 0.75rem;
		font-size: var(--sl-text-xs);
	}
	.msg-title {
		font-weight: 600;
	}
	.segs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.seg {
		display: inline-flex;
		flex-direction: column;
		padding: 0.25rem 0.5rem;
		border-radius: 0.35rem;
		border: 1px solid var(--cp-viz-border);
	}
	.seg[data-kind='tree'] {
		background: color-mix(in srgb, var(--cp-viz-visited) 18%, transparent);
	}
	.seg[data-kind='hub'] {
		background: color-mix(in srgb, var(--cp-mark-candidate) 18%, transparent);
	}
	.total {
		color: var(--sl-color-gray-2);
	}
	@media (max-width: 560px) {
		.ch {
			grid-template-columns: 1fr;
		}
		.pipe {
			max-width: none;
		}
		.arrow {
			transform: rotate(90deg);
		}
	}
</style>
