<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { closureDef } from './closure';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={closureDef} {lang} />
