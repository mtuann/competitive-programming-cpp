<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { dfsDef } from './dfs';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={dfsDef} {lang} />
