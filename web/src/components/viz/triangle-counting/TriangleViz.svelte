<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { triangleDef } from './triangles';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={triangleDef} {lang} />
