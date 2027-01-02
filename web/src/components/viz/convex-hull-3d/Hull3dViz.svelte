<script lang="ts">
	/** `<Hull3dViz client:visible lang="en" />`: the O(n^2) incremental 3D hull, projected (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { hullDemo } from './hull3d';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={hullDemo} {lang} />
