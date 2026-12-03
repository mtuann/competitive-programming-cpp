<script lang="ts">
	/** One state of the 2D Fenwick model: the grid a and the table bit side by side (wraps on phones). */
	import Matrix from '../kit/Matrix.svelte';
	import type { Lang } from '../kit/types';
	import type { F2State } from './fenwick2d';
	import { viewProps } from './view';

	let { state, lang = 'en' }: { state: F2State; lang?: Lang } = $props();
	const v = $derived(viewProps(state, lang));
</script>

<div class="cpv-row f2-row">
	<div class="f2-cell"><Matrix {...v.grid} /></div>
	<div class="f2-cell"><Matrix {...v.bit} /></div>
</div>

<style>
	.f2-row {
		align-items: flex-start;
	}
	.f2-cell {
		flex: 1 1 10rem;
		min-width: 0;
		max-width: 16rem;
	}
</style>
