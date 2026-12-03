<script lang="ts">
	/** Draws one BTreeFrame: the B-tree (keys of a node separated by dots, subtree size under them), counters and the legend. */
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Lang } from '../kit/types';
	import type { BTreeFrame } from './model';

	let { frame, lang = 'en' }: { frame: BTreeFrame; lang?: Lang } = $props();
	const T = {
		en: 'B-tree: the keys of each node, sz = keys in its subtree',
		vi: 'B-tree: các khóa của mỗi nút, sz = số khóa trong cây con',
	} satisfies Record<Lang, string>;
</script>

<div class="cpv-stack">
	<TreeView nodes={frame.nodes} title={T[lang]} slotGap={12} levelHeight={70} minScale={0.75} />
	<Stats items={frame.stats} />
	{#if frame.legend.length}<Legend {lang} items={frame.legend} />{/if}
</div>
