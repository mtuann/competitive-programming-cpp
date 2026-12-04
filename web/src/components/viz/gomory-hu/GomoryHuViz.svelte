<script lang="ts">
	/** Interactive Gusfield / Gomory-Hu (templates/graphs/gomory-hu-tree.cpp). Use with client:visible. */
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { ghDef } from './gomory-hu';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={ghDef} {lang} />
