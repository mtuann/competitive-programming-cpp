<script lang="ts">
	/** `<PerceptronViz client:visible lang="en" />`: the perceptron on 2D points (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { perceptronDemo } from './ml';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={perceptronDemo} {lang} />
