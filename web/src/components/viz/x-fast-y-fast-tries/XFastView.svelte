<script lang="ts">
	/** Draws one XFrame: the trie of stored prefixes (bits, min..max), the sorted leaf list, the hash table level by level, counters and the legend. */
	import Chips from '../kit/Chips.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Lang } from '../kit/types';
	import type { XFrame } from './model';

	let { frame, lang = 'en' }: { frame: XFrame; lang?: Lang } = $props();
	const T = {
		en: 'Stored prefixes with min..max of their keys; dashed = sorted key list',
		vi: 'Tiền tố trong bảng kèm min..max; nét đứt = danh sách khóa đã sắp xếp',
	} satisfies Record<Lang, string>;
	const E = { en: 'the trie is empty', vi: 'trie rỗng' } satisfies Record<Lang, string>;
</script>

<div class="cpv-stack">
	{#if frame.nodes.length}
		<TreeView nodes={frame.nodes} extraEdges={frame.links} title={T[lang]} slotGap={8} levelHeight={62} minScale={0.7} />
	{:else}
		<p class="cpe-stats">{E[lang]}</p>
	{/if}
	<div class="xf-table">
		{#each frame.table as p, i (i)}
			<Chips title={p.title} items={p.items} empty={p.empty} />
		{/each}
	</div>
	<Stats items={frame.stats} />
	{#if frame.legend.length}<Legend {lang} items={frame.legend} />{/if}
</div>

<style>
	.xf-table {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
</style>
