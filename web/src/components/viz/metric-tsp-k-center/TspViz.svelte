<script lang="ts">
	/** `<TspViz client:visible lang="en" />`: MST doubling with shortcuts (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { tourDemo } from './tsp';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={tourDemo} {lang} />
