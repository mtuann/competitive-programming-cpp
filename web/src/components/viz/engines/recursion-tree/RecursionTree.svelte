<script lang="ts">
	/**
	 * Interactive recursion tree: plays `steps` with code panel, variables (current arguments), call stack,
	 * keyboard and share link. Use with client:visible; without it the server renders step `initialIndex`.
	 */
	import type { Snippet } from 'svelte';
	import Legend from '../../kit/Legend.svelte';
	import type { Mark } from '../../kit/marks';
	import type { Lang, Messages, Step } from '../../kit/types';
	import StepPlayer from '../../kit/stepper/StepPlayer.svelte';
	import { legendFor, normaliseLegend, type LegendItems } from '../../kit/stepper/figure';
	import RecursionTreeView from './RecursionTreeView.svelte';
	import { marksIn, type RecursionTreeState } from './recursion-tree';
	import { recursionLegend } from './labels';

	interface Props {
		steps: Step<RecursionTreeState>[];
		code: string;
		messages: Messages;
		lang?: Lang;
		hashKey?: string;
		hashInput?: string;
		onhashinput?: (input: string) => void;
		initialIndex?: number;
		legend?: LegendItems;
		note?: string;
		controls?: Snippet;
		/** Hide `controls` (playback and the share link stay). */
		readonly?: boolean;
		hideStack?: boolean;
		nodeWidth?: number;
	}

	let { steps, code, messages, lang = 'en', hashKey, hashInput, onhashinput, initialIndex = 0, legend, note, controls, readonly, hideStack, nodeWidth }: Props = $props();

	const legendItems = $derived.by(() => {
		if (legend) return normaliseLegend(legend, recursionLegend[lang]);
		const used = new Set<Mark>();
		for (const st of steps) for (const m of marksIn(st.state)) used.add(m);
		return legendFor(used, recursionLegend[lang]);
	});
</script>

<StepPlayer {steps} {code} {messages} {lang} {hashKey} {hashInput} {onhashinput} {initialIndex} {controls} {readonly}>
	{#snippet visual(s: RecursionTreeState)}
		<div class="cpv-stack">
			<RecursionTreeView state={s} {lang} {hideStack} {nodeWidth} />
			<Legend {lang} items={legendItems} />
			{#if note}<p class="cpv-engine-note">{note}</p>{/if}
		</div>
	{/snippet}
</StepPlayer>

<style>
	.cpv-engine-note {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-3);
	}
</style>
