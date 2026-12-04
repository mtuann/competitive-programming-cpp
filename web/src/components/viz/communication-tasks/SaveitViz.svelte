<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { saveitDef } from './saveit';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={saveitDef} {lang} />
