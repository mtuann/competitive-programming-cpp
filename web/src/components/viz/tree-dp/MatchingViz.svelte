<script lang="ts">
	import TreeOpsViz from '../engines/tree-ops/TreeOpsViz.svelte';
	import type { Lang } from '../kit/types';
	import { matchingDef } from './matching';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<TreeOpsViz def={matchingDef} {lang} />
