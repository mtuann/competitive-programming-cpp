<script lang="ts">
	/** `<SweepLineViz client:visible lang="en" />`: count_hv_intersections of sweep-line-events.cpp, opened on the worked example. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { hvDemo } from './sweep';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={hvDemo} {lang} />
