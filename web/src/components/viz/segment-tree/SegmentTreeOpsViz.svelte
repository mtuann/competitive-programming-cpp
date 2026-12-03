<script lang="ts">
	/** Interactive min segment tree (build, min l r, set p x) on the motivating problem's code. Use with client:visible. */
	import SegTreeEngine from '../engines/segment-tree/SegTreeEngine.svelte';
	import type { Lang } from '../kit/types';
	import { stOpsDemo } from './st-ops';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<SegTreeEngine demo={stOpsDemo} {lang} />
