<script lang="ts">
	/** `<InsertHullViz client:visible lang="en" />`: insertions into the two chains, then one query (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { insertDemo } from './insert-hull';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={insertDemo} {lang} />
