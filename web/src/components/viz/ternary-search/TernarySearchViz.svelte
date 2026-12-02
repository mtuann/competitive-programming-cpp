<script lang="ts">
	/** ternary_min on f(1..n) (array-pointers engine). MDX: <TernarySearchViz client:visible lang="en" />. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { ternaryDemo } from './ternary-search';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={ternaryDemo} {lang} />
