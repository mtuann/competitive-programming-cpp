<script lang="ts">
	/** `<GdViz client:visible lang="en" />`: batch gradient descent on the linear-regression loss (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { gdDemo } from './gd';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={gdDemo} {lang} />
