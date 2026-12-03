<script lang="ts">
	/** Interactive heap repair on Potions (keep_nonneg_prefix from the template). Use with client:visible. */
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { potionsDemo } from './potions';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={potionsDemo} {lang} />
