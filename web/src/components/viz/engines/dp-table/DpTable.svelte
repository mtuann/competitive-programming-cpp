<script lang="ts">
	/**
	 * Interactive dp-table: plays `steps` (from the page's generator) with the code panel, variables,
	 * keyboard, share link and a legend. Use with client:visible; without it, the server renders step
	 * `initialIndex` as a still picture.
	 */
	import type { Snippet } from 'svelte';
	import Legend from '../../kit/Legend.svelte';
	import type { Lang, Messages, Step } from '../../kit/types';
	import StepPlayer from '../../kit/stepper/StepPlayer.svelte';
	import DpTableView from './DpTableView.svelte';
	import { marksUsed, type DpTableState } from './dp-table';
	import { dpTableLegend } from './labels';
	import { legendFor, normaliseLegend, type LegendItems } from '../../kit/stepper/figure';

	interface Props {
		steps: Step<DpTableState>[];
		code: string;
		messages: Messages;
		lang?: Lang;
		hashKey?: string;
		hashInput?: string;
		onhashinput?: (input: string) => void;
		initialIndex?: number;
		/** Legend entries; default lists the marks the steps use, with the engine's texts. */
		legend?: LegendItems;
		/** Text under the table (e.g. what rows and columns mean). */
		note?: string;
		controls?: Snippet;
		/** Hide `controls` (playback and the share link stay). */
		readonly?: boolean;
		cellWidth?: number;
	}

	let { steps, code, messages, lang = 'en', hashKey, hashInput, onhashinput, initialIndex = 0, legend, note, controls, readonly, cellWidth }: Props = $props();

	const legendItems = $derived(
		legend ? normaliseLegend(legend, dpTableLegend[lang]) : legendFor(marksUsed(steps), dpTableLegend[lang]),
	);
</script>

<StepPlayer {steps} {code} {messages} {lang} {hashKey} {hashInput} {onhashinput} {initialIndex} {controls} {readonly}>
	{#snippet visual(s: DpTableState)}
		<div class="cpv-stack">
			<DpTableView state={s} {cellWidth} {lang} />
			<Legend {lang} items={legendItems} />
			{#if note}<p class="cpv-engine-note">{note}</p>{/if}
		</div>
	{/snippet}
</StepPlayer>

<style>
	.cpv-engine-note {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
</style>
