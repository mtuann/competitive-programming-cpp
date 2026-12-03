<script lang="ts">
	import TreeOpsViz from '../engines/tree-ops/TreeOpsViz.svelte';
	import type { Lang } from '../kit/types';
	import { lcaPageDef } from './lca';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<TreeOpsViz def={lcaPageDef} {lang} />
