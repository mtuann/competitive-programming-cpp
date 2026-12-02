<script lang="ts">
	/** slope_min (binary search on f(x) <= f(x + 1)) on f(1..n). MDX: <SlopeSearchViz client:visible lang="en" />. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { slopeDemo } from './ternary-search';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={slopeDemo} {lang} />
