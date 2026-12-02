<script lang="ts">
	/** One geometry step: the plane next to its chip panels (stacked on phones), then counters and legend. */
	import Legend from '../../kit/Legend.svelte';
	import type { Lang } from '../../kit/types';
	import Chips from '../../kit/Chips.svelte';
	import Stats from '../../kit/Stats.svelte';
	import Plane from './Plane.svelte';
	import type { GeoFrame } from './types';

	let { frame, lang = 'en' }: { frame: GeoFrame; lang?: Lang } = $props();
</script>

<div class="cpv-stack">
	<div class="geo">
		<div class="plane-box"><Plane scene={frame.scene} {lang} /></div>
		{#if frame.panels?.length}
			<div class="side">
				{#each frame.panels as panel, k (k)}<Chips {...panel} />{/each}
			</div>
		{/if}
	</div>
	{#if frame.stats?.length}<Stats items={frame.stats} />{/if}
	{#if frame.legend?.length}<Legend {lang} items={frame.legend} />{/if}
</div>

<style>
	.geo {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.25rem;
		align-items: flex-start;
	}
	.plane-box {
		flex: 1 1 18rem;
		max-width: 28rem;
		min-width: 0;
		margin: 0;
	}
	.side {
		flex: 1 1 10rem;
		display: grid;
		gap: 0.75rem;
		margin: 0;
	}
</style>
