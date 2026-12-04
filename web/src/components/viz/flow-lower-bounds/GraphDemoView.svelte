<script lang="ts">
	/**
	 * Draws one frame of a graph demo (an EngineDemo whose frame is a graph plus a graph-algo state): the graph, the
	 * side panels and the legend, laid out by the graph-algo engine. Shared by the 4c graph pages (flow lower bounds,
	 * global min cut, Gomory-Hu, directed MST, k shortest paths).
	 */
	import GraphAlgoStage from '../engines/graph-algo/GraphAlgoStage.svelte';
	import { autoLayout } from '../engines/graph-algo/layout';
	import type { Lang } from '../kit/types';
	import type { GraphFrame } from './graph-frame';

	let { frame, lang = 'en' }: { frame: GraphFrame; lang?: Lang } = $props();
	const layout = $derived(autoLayout(frame.g, frame.mode ?? 'circle', 0, frame.pos));
</script>

<GraphAlgoStage state={frame.state} input={frame.g} {layout} legend={frame.legend} {lang} title={frame.title} base={frame.base ?? 1} />
