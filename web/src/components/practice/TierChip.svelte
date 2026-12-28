<script lang="ts">
	/**
	 * Easy / Medium / Hard (and the finer steps of the external catalog) as a pill: a colored dot plus the word, so the
	 * color is never the only sign. Used by the Problem Finder (hydrated) and, without `client:`, by NotesIndex and
	 * LadderPage. `tier` is the value in the data ('easy', 'medium-hard', 'theory', …), `label` the translated word.
	 */
	let { tier, label }: { tier: string; label: string } = $props();
</script>

<span class="tier-chip" data-d={tier}>{label}</span>

<style>
	.tier-chip {
		--tier: var(--sl-color-gray-3);
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.05rem 0.5rem;
		border: 1px solid color-mix(in srgb, var(--tier) 55%, transparent);
		border-radius: 1rem;
		font-size: var(--sl-text-xs);
		font-weight: 600;
		line-height: 1.5;
		white-space: nowrap;
		color: var(--sl-color-white);
		background: color-mix(in srgb, var(--tier) 18%, transparent);
	}
	.tier-chip::before {
		content: '';
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 50%;
		background: var(--tier);
	}
	[data-d='easy'],
	[data-d='easy-medium'] {
		--tier: var(--cp-mark-done);
	}
	[data-d='medium'] {
		--tier: var(--sl-color-accent);
	}
	[data-d='medium-hard'],
	[data-d='hard'] {
		--tier: var(--cp-viz-active);
	}
	[data-d='very-hard'] {
		--tier: var(--cp-mark-bad);
	}
	[data-d='theory'] {
		--tier: var(--cp-mark-candidate);
	}
</style>
