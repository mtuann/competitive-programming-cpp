<script lang="ts">
	/** `<EarClippingViz client:visible lang="en" />`: the ear-clipping template on a simple polygon you type (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { earDemo } from './ear';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={earDemo} {lang} />
