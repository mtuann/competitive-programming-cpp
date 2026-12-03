<script lang="ts">
	/** `<HalfPlaneViz client:visible lang="en" />`: the angle sort and the deque on a polygon's kernel (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { hpiDemo } from './hpi';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={hpiDemo} {lang} />
