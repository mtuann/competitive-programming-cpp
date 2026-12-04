<script lang="ts">
	/**
	 * Overview figure (static, no `client:`): the five positions of two circles, each with its condition on
	 * d = |AB|, its common points (dots) and its common tangents (dashed). Text names every case.
	 */
	import Legend from '../kit/Legend.svelte';
	import type { Lang } from '../kit/types';
	import Plane from '../engines/geometry/Plane.svelte';
	import { casesFigure, casesLegend } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const cases = $derived(casesFigure(lang));
	const heading = $derived(lang === 'vi' ? 'Vị trí của hai đường tròn A, B (d = |AB|)' : 'Positions of two circles A, B (d = |AB|)');
</script>

<figure class="cases cpv-stack" aria-label={heading}>
	<figcaption class="head">{heading}</figcaption>
	<div class="grid">
		{#each cases as c (c.t)}
			<div class="cell">
				<div class="title"><code>{c.title}</code></div>
				<Plane scene={c.scene} {lang} maxWidth={200} />
				<div class="cap">{c.caption}</div>
			</div>
		{/each}
	</div>
	<Legend {lang} items={casesLegend[lang]} />
</figure>

<style>
	.cases {
		margin: 1rem 0;
	}
	.head {
		font-weight: 600;
		margin-bottom: 0.5rem;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: 0.75rem;
	}
	.cell {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
		min-width: 0;
	}
	.title,
	.cap {
		font-size: var(--sl-text-xs);
		text-align: center;
	}
	.cell :global(svg) {
		max-width: 100%;
		height: auto;
		/* tangent lines run past the view; keep them inside their own cell */
		overflow: hidden;
	}
</style>
