<script lang="ts">
	/** `<FloorSumViz client:visible lang="en" />`: the floor_sum loop on its lattice points (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { floorSumDemo } from './floor-sum';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={floorSumDemo} {lang} />
