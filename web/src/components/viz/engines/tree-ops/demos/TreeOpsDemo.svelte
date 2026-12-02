<script lang="ts">
	/** Demo wrapper for the engine demo page (see graph-algo/demos/GraphAlgoDemo.svelte). */
	import type { Lang } from '../../../kit/types';
	import TreeOpsViz from '../TreeOpsViz.svelte';
	import { diameterDef } from './diameter';
	import { lcaDef } from './lca';
	import { rerootDef } from './reroot';
	import { subtreeDef } from './subtree';

	const defs = { subtree: subtreeDef, diameter: diameterDef, lca: lcaDef, reroot: rerootDef };
	let { demo, lang = 'en' }: { demo: keyof typeof defs; lang?: Lang } = $props();
</script>

<TreeOpsViz def={defs[demo]} {lang} />
