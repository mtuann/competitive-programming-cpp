<script lang="ts">
	/** `<AliensViz client:visible lang="en" />`: aliens_max of templates/dp/aliens-trick-nonadjacent-max.cpp, probe by probe (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { aliensDemo } from './aliens';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={aliensDemo} {lang} />
