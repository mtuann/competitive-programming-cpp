<script lang="ts">
	import SegTreeEngine from '../engines/segment-tree/SegTreeEngine.svelte';
	import type { Lang } from '../kit/types';
	import { beatsDemo } from './beats';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<SegTreeEngine demo={beatsDemo} {lang} />
