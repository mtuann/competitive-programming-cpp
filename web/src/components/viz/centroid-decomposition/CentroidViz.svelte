<script lang="ts">
	import TreeOpsViz from '../engines/tree-ops/TreeOpsViz.svelte';
	import type { Lang } from '../kit/types';
	import { cdPageDef } from './centroid';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<TreeOpsViz def={cdPageDef} {lang} />
