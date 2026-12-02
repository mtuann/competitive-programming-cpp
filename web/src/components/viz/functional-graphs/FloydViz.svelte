<script lang="ts">
	/** Floyd's tortoise and hare on a functional graph (graph-algo engine). MDX: <FloydViz client:visible lang="en" />. */
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { floydDef } from './functional-graphs';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={floydDef} {lang} />
