<script lang="ts">
	/** `<AngularSweepViz client:visible lang="en" />`: one pivot of solutions/geometry/sweep-line/oil.cpp, opened on sample 1 divided by 10. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { oilDemo } from './angular';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={oilDemo} {lang} />
