<script lang="ts">
	/** Draws one HeapFrame: the forest of leftist heaps (key; #id and dist), the waiting merge calls, a legend. */
	import Chips from '../kit/Chips.svelte';
	import Legend from '../kit/Legend.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Lang } from '../kit/types';
	import type { HeapFrame } from './leftist';

	let { frame, lang = 'en', stack = true }: { frame: HeapFrame; lang?: Lang; stack?: boolean } = $props();
</script>

<div class="cpv-stack">
	<TreeView nodes={frame.nodes} title={frame.title} nodeWidth={50} slotGap={6} levelHeight={60} minScale={0.7} />
	{#if stack}<Chips title={frame.stackTitle} items={frame.stack.map((t, i) => ({ text: t, mark: i === frame.stack.length - 1 ? 'active' : 'visited' }))} empty="—" />{/if}
	{#if frame.legend.length}<Legend {lang} items={frame.legend} />{/if}
</div>
