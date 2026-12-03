<script lang="ts">
	/** Interactive segment tree merging (two count trees over [1, m]) on the template's merge. Use with client:visible. */
	import SegTreeEngine from '../engines/segment-tree/SegTreeEngine.svelte';
	import type { Lang } from '../kit/types';
	import { mergeDemo } from './merge-demo';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<SegTreeEngine demo={mergeDemo} {lang} />
