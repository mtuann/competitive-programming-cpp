<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { bkDef } from './bk';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={bkDef} {lang} />
