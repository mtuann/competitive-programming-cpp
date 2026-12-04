<script lang="ts">
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { postmanDef } from './postman';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={postmanDef} {lang} />
