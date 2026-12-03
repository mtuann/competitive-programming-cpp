<script lang="ts">
	/** `<MinkowskiViz client:visible lang="en" />`: the two-pointer merge of two edge lists (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { minkDemo } from './mink';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={minkDemo} {lang} />
