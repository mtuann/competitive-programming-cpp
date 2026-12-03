<script lang="ts">
	/** `<CountingGeometryViz client:visible lang="en" />`: count_right_triangles of direction-counting.cpp, opened on the worked example. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { rightDemo } from './directions';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={rightDemo} {lang} />
