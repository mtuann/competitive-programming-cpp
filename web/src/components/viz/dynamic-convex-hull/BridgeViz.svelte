<script lang="ts">
	/** `<BridgeViz client:visible lang="en" />`: the bridge search of the fully dynamic hull (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { bridgeDemo } from './bridge';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={bridgeDemo} {lang} />
