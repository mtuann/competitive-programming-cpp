<script lang="ts">
	/** Visualizer of the Optimization And Duality page: max flow, then the dual solution read from the cut. */
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { flowDualDef } from './flow-dual';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={flowDualDef} {lang} />
