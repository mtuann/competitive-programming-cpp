<script lang="ts">
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { findLinesDemo } from './findlines';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={findLinesDemo} {lang} />
