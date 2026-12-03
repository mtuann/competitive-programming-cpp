<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { bellmanFordDef } from './bellman-ford';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={bellmanFordDef} {lang} />
