<script lang="ts">
	/** The Segment Intersection page's player: the geometry engine's demo opening on CSES sample test 4. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { segPageDemo } from './figures';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={segPageDemo} {lang} />
