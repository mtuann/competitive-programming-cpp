<script lang="ts">
	/** `<PointLocationViz client:visible lang="en" />`: the sweep of segments_below with the face of every query (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { sweepDemo } from './sweep';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={sweepDemo} {lang} />
