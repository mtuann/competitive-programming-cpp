<script lang="ts">
	/** Li Chao tree insertion and query (templates/dp/li-chao-tree.cpp) on the segment-tree engine. */
	import SegTreeEngine from '../engines/segment-tree/SegTreeEngine.svelte';
	import type { Lang } from '../kit/types';
	import { lichaoDemo } from './lichao';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<SegTreeEngine demo={lichaoDemo} {lang} />
