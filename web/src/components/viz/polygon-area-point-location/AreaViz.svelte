<script lang="ts">
	/** The shoelace player (templates/geometry/shoelace-area.cpp), opened on the page's worked example. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { areaDemo } from './figures';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={areaDemo} {lang} />
