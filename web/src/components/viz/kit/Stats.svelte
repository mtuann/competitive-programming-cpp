<script lang="ts">
	/** A row of "label = value" counters under a visual; `mark` colors the value. */
	import type { Stat } from './stepper/demo';
	let { items }: { items: Stat[] } = $props();
</script>

{#if items.length}
	<p class="cpe-stats">
		{#each items as it, i (i)}
			<span>{it.label} = <b data-mark={it.mark}>{it.value}</b></span>
		{/each}
	</p>
{/if}

<style>
	.cpe-stats {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		margin: 0;
		font-family: var(--sl-font-mono);
		font-size: var(--sl-text-sm);
		color: var(--sl-color-gray-2);
		font-variant-ligatures: none;
	}
	b {
		color: var(--sl-color-white);
	}
	/* text colors: the -ink tokens (theme.css), which meet 4.5:1 where the shape fills would not */
	b[data-mark='active'] {
		color: var(--cp-mark-active-ink);
		opacity: 1;
	}
	b[data-mark='visited'] {
		color: var(--cp-mark-visited-ink);
	}
	b[data-mark='done'] {
		color: var(--cp-mark-done-ink);
	}
	b[data-mark='candidate'] {
		color: var(--cp-mark-candidate-ink);
	}
	b[data-mark='bad'] {
		color: var(--cp-mark-bad-ink);
	}
	/* muted: a gray value at full opacity, not the global 0.35 fade (that fade made the text unreadable) */
	b[data-mark='muted'] {
		color: var(--cp-mark-muted-ink);
		opacity: 1;
	}
</style>
