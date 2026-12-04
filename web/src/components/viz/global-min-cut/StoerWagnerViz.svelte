<script lang="ts">
	/** Interactive Stoer-Wagner (templates/graphs/stoer-wagner-global-mincut.cpp). Use with client:visible. */
	import GraphAlgoViz from '../engines/graph-algo/GraphAlgoViz.svelte';
	import type { Lang } from '../kit/types';
	import { swDef } from './stoer-wagner';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GraphAlgoViz def={swDef} {lang} />
