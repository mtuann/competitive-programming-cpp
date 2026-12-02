<script lang="ts">
	import TreeOpsViz from '../engines/tree-ops/TreeOpsViz.svelte';
	import type { Lang } from '../kit/types';
	import { rootingDef } from './rooting';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<TreeOpsViz def={rootingDef} {lang} />
