<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { secondBestDef } from './second-best';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={secondBestDef} {lang} />
