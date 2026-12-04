<script lang="ts">
	/** `<NewtonViz client:visible lang="en" />`: newton_safe on x² − c with its bracket (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { newtonDemo } from './numerical';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={newtonDemo} {lang} />
