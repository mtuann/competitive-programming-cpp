<script lang="ts">
	/** `<KCenterViz client:visible lang="en" />`: the farthest-first k-center greedy (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { kcDemo } from './tsp';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={kcDemo} {lang} />
