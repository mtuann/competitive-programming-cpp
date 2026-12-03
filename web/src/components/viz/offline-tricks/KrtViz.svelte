<script lang="ts">
	/** Interactive Kruskal reconstruction tree build and query. Use with client:visible. */
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { krtDef } from './krt';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={krtDef} {lang} />
