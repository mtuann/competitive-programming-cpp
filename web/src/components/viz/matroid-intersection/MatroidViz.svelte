<script lang="ts">
	/** `<MatroidViz client:visible lang="en" />`: matroid_intersection_maximum on a rainbow forest (graph-algo engine). */
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { matroidDef } from './matroid';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={matroidDef} {lang} />
