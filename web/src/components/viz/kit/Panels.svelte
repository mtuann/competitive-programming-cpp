<script lang="ts">
	/** Side panels shared by the engines: queue, stack, priority queue, arrays, tables, forests, chips, text (see panels.ts). */
	import ArrayStrip from './ArrayStrip.svelte';
	import Chips from './Chips.svelte';
	import Matrix from './Matrix.svelte';
	import TreeView from './TreeView.svelte';
	import { panelLabels } from './labels';
	import type { Mark } from './marks';
	import type { Panel } from './panels';
	import { tr, type Lang } from './types';

	let { panels, lang }: { panels: Panel[]; lang: Lang } = $props();
	const L = $derived(panelLabels[lang]);

	/** Narrower cells for long rows of short values; below 0.8 scale the strip scrolls instead of shrinking. */
	const MIN_SCALE = 0.8;
	const short = (vals: (string | number)[]) => vals.every((v) => String(v).length <= 2);
	const stripWidth = (vals: (string | number)[], subs?: unknown[]) => (!subs && vals.length > 7 && short(vals) ? 32 : undefined);
	const tableWidth = (rows: (string | number)[][]) => (rows[0]?.length > 7 && short(rows.flat()) ? 30 : undefined);
	const listMarks = (marks: (Mark | undefined)[] | undefined) => Object.fromEntries((marks ?? []).map((m, i) => [i, m]));
</script>

<div class="cpv-panels">
	{#each panels as p, k (k)}
		<div class="cpv-panel" class:wide={p.kind === 'table' || p.kind === 'forest'}>
			{#if p.kind === 'queue' || p.kind === 'stack'}
				{#if p.items.length}
					<ArrayStrip
						title={tr(p.title, lang)}
						values={p.items}
						indexBase={null}
						marks={listMarks(p.marks)}
						pointers={[p.kind === 'queue' ? { at: 0, label: L.front } : { at: p.items.length - 1, label: L.top }]}
						minScale={MIN_SCALE}
					/>
				{:else}
					<p class="cpv-panel-empty"><span class="cpv-panel-title">{tr(p.title, lang)}</span>{L.empty}</p>
				{/if}
			{:else if p.kind === 'pq'}
				{#if p.items.length}
					<ArrayStrip
						title={`${tr(p.title, lang)} (${L.pqHint})`}
						values={p.items.map((it) => it.key)}
						subs={p.items.map((it) => it.value)}
						indexBase={null}
						marks={listMarks(p.items.map((it) => it.mark))}
						pointers={[{ at: 0, label: L.top }]}
						minScale={MIN_SCALE}
					/>
				{:else}
					<p class="cpv-panel-empty"><span class="cpv-panel-title">{tr(p.title, lang)}</span>{L.empty}</p>
				{/if}
			{:else if p.kind === 'array'}
				{#if p.values.length}
					<ArrayStrip
						title={tr(p.title, lang)}
						values={p.values}
						marks={p.marks}
						subs={p.subs}
						indexBase={p.indexBase === undefined ? 0 : p.indexBase}
						pointers={p.pointers}
						cellWidth={stripWidth(p.values, p.subs)}
						minScale={MIN_SCALE}
					/>
				{:else}
					<p class="cpv-panel-empty"><span class="cpv-panel-title">{tr(p.title, lang)}</span>{L.empty}</p>
				{/if}
			{:else if p.kind === 'table'}
				<Matrix
					title={tr(p.title, lang)}
					rows={p.rows}
					rowHeaders={p.rowHeaders}
					colHeaders={p.colHeaders ?? Array.from({ length: Math.max(0, ...p.rows.map((r) => r.length)) }, (_, i) => i)}
					marks={p.marks}
					colMarks={p.colMarks}
					cellHeight={30}
					cellWidth={tableWidth(p.rows)}
					minScale={MIN_SCALE}
				/>
			{:else if p.kind === 'forest'}
				<div class="cpv-forest"><TreeView title={tr(p.title, lang)} nodes={p.nodes} directed={p.directed} /></div>
			{:else if p.kind === 'chips'}
				<Chips title={tr(p.title, lang)} items={p.items} ends={p.ends} empty={L.empty} />
			{:else if p.kind === 'text'}
				<p class="cpv-panel-empty"><span class="cpv-panel-title">{tr(p.title, lang)}</span><span class="cpv-panel-text">{tr(p.text, lang)}</span></p>
			{/if}
		</div>
	{/each}
</div>

<style>
	.cpv-panels {
		display: flex;
		flex-wrap: wrap;
		gap: 0.9rem 1.4rem;
		align-items: flex-start;
		margin: 0;
	}
	.cpv-panel {
		flex: 1 1 13rem;
		min-width: 0;
		max-width: 100%;
		margin: 0;
	}
	.cpv-panel.wide {
		flex-basis: 100%;
	}
	.cpv-forest {
		max-width: 26rem;
	}
	.cpv-panel-empty {
		margin: 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-3);
	}
	.cpv-panel-title {
		display: block;
		font-size: 12px;
		font-weight: 600;
		margin-bottom: 0.3rem;
	}
	.cpv-panel-text {
		color: var(--sl-color-text);
		font-family: var(--sl-font-mono);
		font-size: 0.82rem;
		overflow-wrap: anywhere;
	}
</style>
