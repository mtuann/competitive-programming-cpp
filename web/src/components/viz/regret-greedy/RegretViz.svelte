<script lang="ts">
	/** Interactive greedy with regret (heap + linked list), running min_nonadjacent of the template. Use with client:visible. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { regretDemo } from './regret';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={regretDemo} {lang} />
