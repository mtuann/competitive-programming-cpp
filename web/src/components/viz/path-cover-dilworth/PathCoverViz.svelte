<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { pathCoverDef } from './path-cover';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={pathCoverDef} {lang} />
