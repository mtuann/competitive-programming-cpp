<script lang="ts">
	/** `<NearestPairViz client:visible lang="en" />`: the closest-pair sweep of closest-pair-sweep.cpp, opened on the worked example. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { nearestPairDemo } from './sweep';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={nearestPairDemo} {lang} />
