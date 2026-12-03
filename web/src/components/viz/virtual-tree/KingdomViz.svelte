<script lang="ts">
	import TreeOpsViz from '../engines/tree-ops/TreeOpsViz.svelte';
	import type { Lang } from '../kit/types';
	import { kdPageDef } from './virtual-tree';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<TreeOpsViz def={kdPageDef} {lang} />
