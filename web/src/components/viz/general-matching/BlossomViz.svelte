<script lang="ts">
	/** Interactive Edmonds' blossom (templates/graphs/edmonds-blossom.cpp). Use with client:visible. */
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { blossomDef } from './blossom';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={blossomDef} {lang} />
