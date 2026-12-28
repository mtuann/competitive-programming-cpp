<script lang="ts">
	/** The scan of CSES Increasing Array (array-pointers engine). MDX: <IncreasingArrayViz client:visible lang="en" />. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { scanDemo } from './increasing-array';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={scanDemo} {lang} />
