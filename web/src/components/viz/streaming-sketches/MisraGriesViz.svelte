<script lang="ts">
	/** Interactive Misra-Gries (K = 1 is Boyer-Moore), running MisraGries::add / reduce of the template. Use with client:visible. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { mgDemo } from './streaming';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={mgDemo} {lang} />
