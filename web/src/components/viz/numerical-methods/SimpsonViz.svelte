<script lang="ts">
	/** `<SimpsonViz client:visible lang="en" />`: adaptive Simpson, one call per step (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { simpsonDemo } from './numerical';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={simpsonDemo} {lang} />
