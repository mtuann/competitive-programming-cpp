<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import { dijkstraDef } from '../engines/graph-algo/demos/dijkstra';
	import type { Lang } from '../kit/types';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={dijkstraDef} {lang} />
