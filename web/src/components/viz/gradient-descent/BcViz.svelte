<script lang="ts">
	/** `<BcViz client:visible lang="en" />`: the Badoiu-Clarkson iteration for the minimax point (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { bcDemo } from './gd';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={bcDemo} {lang} />
