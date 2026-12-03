<script lang="ts">
	/** Interactive dynamic segment tree (add p d, sum l r over [1, N]) on the template's own code. Use with client:visible. */
	import SegTreeEngine from '../engines/segment-tree/SegTreeEngine.svelte';
	import type { Lang } from '../kit/types';
	import { dynDemo } from './dyn-ops';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<SegTreeEngine demo={dynDemo} {lang} />
