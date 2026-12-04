<script lang="ts">
	/** Repeated attractors of IOI 2017 Toy Train (graph-algo engine), running templates/math/attractor.cpp. */
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import { attractorDef } from './attractor';
	import type { Lang } from '../kit/types';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={attractorDef} {lang} />
