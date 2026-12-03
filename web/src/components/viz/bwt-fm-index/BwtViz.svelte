<script lang="ts">
	/** Interactive BWT demos (matrix, LF walk, backward search) on the array-pointers engine. Use with client:visible. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { bwtLfDemo, bwtMatrixDemo, bwtSearchDemo } from './bwt';

	let { lang = 'en', which = 'search' }: { lang?: Lang; which?: 'matrix' | 'lf' | 'search' } = $props();
</script>

{#if which === 'matrix'}
	<ArrayPointersEngine demo={bwtMatrixDemo} {lang} />
{:else if which === 'lf'}
	<ArrayPointersEngine demo={bwtLfDemo} {lang} />
{:else}
	<ArrayPointersEngine demo={bwtSearchDemo} {lang} />
{/if}
