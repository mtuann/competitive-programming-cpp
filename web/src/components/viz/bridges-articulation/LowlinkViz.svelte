<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { lowlinkDef } from './lowlink';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={lowlinkDef} {lang} />
