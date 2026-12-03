<script lang="ts">
	/** `<ManhattanViz client:visible lang="en" />`: the farthest pair after every point (CSES 3410), geometry engine. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { farthestDemo } from './manhattan';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={farthestDemo} {lang} />
