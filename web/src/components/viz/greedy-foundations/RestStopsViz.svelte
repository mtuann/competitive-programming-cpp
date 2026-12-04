<script lang="ts">
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { restDemo } from './reststops';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={restDemo} {lang} />
