<script lang="ts">
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { buildDemo } from './build-permutation';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={buildDemo} {lang} />
