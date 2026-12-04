<script lang="ts">
	/**
	 * A titled panel of chips: a stack, a deque, an active set. Chips are drawn in order (left = bottom /
	 * front); `ends` labels the two ends (e.g. ["bottom", "top"]). Plain HTML, so it wraps on phones.
	 */
	import type { Chip } from './stepper/demo';
	interface Props {
		title: string;
		items: Chip[];
		/** Shown when there are no chips. */
		empty?: string;
		ends?: [string, string];
	}
	let { title, items, empty = '∅', ends }: Props = $props();
</script>

<div class="cpe-chips">
	<div class="cpe-chips-title">{title}</div>
	<div class="cpe-chips-row">
		{#if ends && items.length}<span class="end">{ends[0]}</span>{/if}
		{#each items as c, i (i)}
			<span class="chip" data-mark={c.mark}>
				<span class="t">{c.text}</span>
				{#if c.sub !== undefined}<span class="s">{c.sub}</span>{/if}
			</span>
		{:else}
			<span class="none">{empty}</span>
		{/each}
		{#if ends && items.length}<span class="end">{ends[1]}</span>{/if}
	</div>
</div>

<style>
	.cpe-chips {
		margin: 0;
		min-width: 0;
	}
	.cpe-chips-title {
		font-size: 12px;
		font-weight: 600;
		color: var(--sl-color-gray-2);
		margin-bottom: 0.3rem;
	}
	.cpe-chips-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		align-items: center;
		margin: 0;
	}
	.chip {
		display: inline-grid;
		justify-items: center;
		min-width: 2.2rem;
		padding: 0.15rem 0.45rem;
		border-radius: 0.4rem;
		border: 1px solid var(--cp-viz-node-stroke);
		background: var(--cp-viz-cell);
		color: var(--cp-viz-cell-text);
		font-family: var(--sl-font-mono);
		font-size: 0.82rem;
		line-height: 1.25;
		margin: 0;
	}
	.chip .s {
		font-size: 0.68rem;
	}
	.chip[data-mark='active'] {
		background: var(--cp-viz-active);
		border-color: var(--cp-viz-active);
		color: var(--cp-viz-active-text);
	}
	/* visited / bad: the -bg tokens (theme.css), deep enough for the white -text at 4.5:1 in dark */
	.chip[data-mark='visited'] {
		background: var(--cp-viz-visited-bg);
		border-color: var(--cp-viz-visited-bg);
		color: var(--cp-viz-visited-text);
	}
	.chip[data-mark='done'] {
		background: var(--cp-mark-done);
		border-color: var(--cp-mark-done);
		color: var(--cp-mark-done-text);
	}
	.chip[data-mark='candidate'] {
		background: var(--cp-mark-candidate);
		border-color: var(--cp-mark-candidate);
		color: var(--cp-mark-candidate-text);
	}
	.chip[data-mark='bad'] {
		background: var(--cp-mark-bad-bg);
		border-color: var(--cp-mark-bad-bg);
		color: var(--cp-mark-bad-text);
	}
	.chip[data-mark='range'] {
		background: var(--cp-viz-range);
	}
	.end,
	.none {
		font-size: 0.72rem;
		color: var(--sl-color-gray-2);
		margin: 0;
	}
</style>
