<script lang="ts">
	import ArrayPointersEngine from '../engines/array-pointers/ArrayPointersEngine.svelte';
	import type { Lang } from '../kit/types';
	import { threeSumDemo } from './three-sum';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<ArrayPointersEngine demo={threeSumDemo} {lang} />
