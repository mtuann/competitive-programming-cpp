<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { compDef } from './components';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={compDef} {lang} />
