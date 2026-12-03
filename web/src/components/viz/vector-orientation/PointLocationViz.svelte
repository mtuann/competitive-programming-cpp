<script lang="ts">
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { pointLocationDemo } from './point-location';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={pointLocationDemo} {lang} />
