<script lang="ts">
	/** Draws one DdpFrame: the tree (heavy edges blue, HLD positions as badges), the stored values, a 2 x 2 matrix, a legend. */
	import Legend from '../kit/Legend.svelte';
	import Matrix from '../kit/Matrix.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Lang } from '../kit/types';
	import type { DdpFrame } from './ddp';

	let { frame, lang = 'en' }: { frame: DdpFrame; lang?: Lang } = $props();
</script>

<div class="cpv-stack">
	<TreeView nodes={frame.nodes} title={frame.title} nodeWidth={54} slotGap={8} levelHeight={64} minScale={0.75} />
	<div class="ddp-row">
		<Matrix rows={frame.rows} rowHeaders={frame.rowHeaders} colHeaders={frame.colHeaders} marks={frame.cellMarks} title={frame.tableTitle} cellWidth={40} cellHeight={28} minScale={0.8} />
		{#if frame.mat}<Matrix rows={frame.mat.rows} title={frame.mat.title} cellWidth={44} cellHeight={28} />{/if}
	</div>
	{#if frame.legend.length}<Legend {lang} items={frame.legend} />{/if}
</div>

<style>
	.ddp-row {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		align-items: flex-start;
	}
</style>
