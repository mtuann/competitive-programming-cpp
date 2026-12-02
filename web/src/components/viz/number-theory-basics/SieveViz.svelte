<script lang="ts">
	/** Interactive SPF sieve + divisor count (array-pointers engine): <SieveViz client:visible lang="vi" /> */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { sieveDemo } from './sieve';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={sieveDemo} {lang} />
