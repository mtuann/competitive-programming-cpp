<script lang="ts">
	/**
	 * Demo wrapper used by the engine demo page: picks a demo definition by name, so the page can hydrate it
	 * with client:visible (functions cannot be passed as props through Astro's client: boundary).
	 * A topic page writes the same 5-line wrapper for its own definition.
	 */
	import type { Lang } from '../../../kit/types';
	import GraphAlgoViz from '../GraphAlgoViz.svelte';
	import { bfsDef } from './bfs';
	import { dijkstraDef } from './dijkstra';
	import { kruskalDef } from './kruskal';
	import { topoDef } from './topo';

	const defs = { bfs: bfsDef, dijkstra: dijkstraDef, kruskal: kruskalDef, topo: topoDef };
	let { demo, lang = 'en' }: { demo: keyof typeof defs; lang?: Lang } = $props();
</script>

<GraphAlgoViz def={defs[demo]} {lang} />
