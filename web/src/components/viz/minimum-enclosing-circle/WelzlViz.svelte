<script lang="ts">
	/** `<WelzlViz client:visible lang="en" />`: Welzl's three loops on the Library Checker sample (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { welzlDemo } from './welzl';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={welzlDemo} {lang} />
