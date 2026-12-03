<script lang="ts">
	import TreeOpsViz from '../engines/tree-ops/TreeOpsViz.svelte';
	import type { Lang } from '../kit/types';
	import { tourDef } from './tour';
	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<TreeOpsViz def={tourDef} {lang} />
