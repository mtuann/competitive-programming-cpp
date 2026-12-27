<script lang="ts">
	/** The edge-by-edge player of count_faces (templates/graphs/planar-faces.cpp), opened on the worked example. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { drawingDemo } from './drawing';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={drawingDemo} {lang} />
