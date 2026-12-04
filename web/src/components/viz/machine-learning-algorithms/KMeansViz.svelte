<script lang="ts">
	/** `<KMeansViz client:visible lang="en" />`: Lloyd's k-means iteration on 2D points (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { kmeansDemo } from './ml';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={kmeansDemo} {lang} />
