<script lang="ts">
	/** Repeated attractors of IOI 2017 Toy Train (graph-algo engine), running templates/math/attractor.cpp. */
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import { attractorDef } from './attractor';
	let { lang = 'en' } = $props();
</script>

<GraphAlgoViz def={attractorDef} {lang} />
