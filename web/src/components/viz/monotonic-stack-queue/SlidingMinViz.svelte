<script lang="ts">
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import { slidingMinDemo } from '../engines/array-pointers/demos/sliding-min';
	import type { Lang } from '../kit/types';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={slidingMinDemo} {lang} />
