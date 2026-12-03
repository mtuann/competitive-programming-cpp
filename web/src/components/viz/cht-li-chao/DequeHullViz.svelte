<script lang="ts">
	/** Monotone deque convex hull trick (templates/dp/cht-monotone.cpp) on the geometry engine. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { dequeDemo } from './deque';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={dequeDemo} {lang} />
