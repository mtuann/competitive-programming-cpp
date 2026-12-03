<script lang="ts">
	/** The point-in-polygon player (templates/geometry/point-in-polygon.cpp), opened on the worked example. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { pipPageDemo } from './figures';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={pipPageDemo} {lang} />
