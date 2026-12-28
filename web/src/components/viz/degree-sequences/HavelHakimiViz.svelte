<script lang="ts">
	/** Interactive Havel-Hakimi on a small degree sequence: the template's havel_hakimi() line by line. */
	import FieldError from '../kit/FieldError.svelte';
	import StepPlayer from '../kit/stepper/StepPlayer.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import HHView from './HHView.svelte';
	import { CODE, EXAMPLE_TEXT, hhSteps, messages, parseDegrees, randomDegrees, type HHState } from './havel-hakimi';
	import { VIEW_TEXT } from './view';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const text = $derived(VIEW_TEXT[lang]);

	let raw = $state(EXAMPLE_TEXT);
	let input = $state(EXAMPLE_TEXT);
	let error = $state(false);
	const steps = $derived(collect(hhSteps(parseDegrees(input) ?? parseDegrees(EXAMPLE_TEXT)!)));

	function apply(t = raw) {
		error = parseDegrees(t) === null;
		if (error) return;
		input = raw = t;
	}
	function randomize() {
		apply(randomDegrees(Math.random).join(' '));
	}
</script>

<StepPlayer {steps} code={CODE} {messages} {lang} hashKey="hh" hashInput={input} onhashinput={(t) => apply(t)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input}: {text.input}</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLE_TEXT)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
	{#snippet visual(s: HHState)}
		<div class="cpv-stack">
			<HHView state={s} {lang} />
			<Legend {lang} items={text.legend} />
		</div>
	{/snippet}
</StepPlayer>
