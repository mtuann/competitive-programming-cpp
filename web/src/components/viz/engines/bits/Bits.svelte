<script lang="ts">
	/**
	 * Interactive bits view: plays `steps` with code panel, variables, keyboard and share link.
	 * Use with client:visible; without it the server renders step `initialIndex`.
	 */
	import type { Snippet } from 'svelte';
	import Legend from '../../kit/Legend.svelte';
	import type { Mark } from '../../kit/marks';
	import type { Lang, Messages, Step } from '../../kit/types';
	import StepPlayer from '../../kit/stepper/StepPlayer.svelte';
	import { legendFor, normaliseLegend, type LegendItems } from '../../kit/stepper/figure';
	import BitsView from './BitsView.svelte';
	import { marksIn, type BitsState } from './bits';
	import { bitsLegend } from './labels';

	interface Props {
		steps: Step<BitsState>[];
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
	}

	let { steps, code, messages, lang = 'en', hashKey, hashInput, onhashinput, initialIndex = 0, legend, note, controls, readonly }: Props = $props();

	const legendItems = $derived.by(() => {
		if (legend) return normaliseLegend(legend, bitsLegend[lang]);
		const used = new Set<Mark>();
		for (const st of steps) for (const m of marksIn(st.state)) used.add(m);
		return legendFor(used, bitsLegend[lang]);
	});
</script>

<StepPlayer {steps} {code} {messages} {lang} {hashKey} {hashInput} {onhashinput} {initialIndex} {controls} {readonly}>
	{#snippet visual(s: BitsState)}
		<div class="cpv-stack">
			<BitsView state={s} {lang} />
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
