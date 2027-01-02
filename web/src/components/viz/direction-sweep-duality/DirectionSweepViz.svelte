<script lang="ts">
	/** `<DirectionSweepViz client:visible lang="en" />`: the direction sweep looking for a triangle of area S (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { sweepDemo } from './direction';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={sweepDemo} {lang} />
