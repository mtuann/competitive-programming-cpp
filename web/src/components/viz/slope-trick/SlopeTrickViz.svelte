<script lang="ts">
	/** `<SlopeTrickViz client:visible lang="en" />`: the SlopeTrick struct of templates/dp/slope-trick-basic.cpp, operation by operation (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { slopeDemo } from './slope-trick';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={slopeDemo} {lang} />
