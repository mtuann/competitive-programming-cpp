<script lang="ts">
	/** Interactive parallel binary search (New Roads Queries). Use with client:visible. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { pbsDemo } from './pbs';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={pbsDemo} {lang} />
