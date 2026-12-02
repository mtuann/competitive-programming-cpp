<script lang="ts">
	/** Interactive Fenwick tree: prefix / range sums and point updates on the template's struct, with the
	 *  responsibility range of every touched bit[i] as a bracket. Use with client:visible. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { fenwickDemo } from './fenwick-ops';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={fenwickDemo} {lang} />
