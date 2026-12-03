<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { dominatorDef } from './dominator';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={dominatorDef} {lang} />
