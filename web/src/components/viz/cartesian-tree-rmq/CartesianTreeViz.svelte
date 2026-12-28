<script lang="ts">
	/** Interactive Cartesian tree build: the template's stack loop, one pop or one insertion per step. */
	import FieldError from '../kit/FieldError.svelte';
	import StepPlayer from '../kit/stepper/StepPlayer.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import CTView from './CTView.svelte';
	import { CT_CODE, CT_EXAMPLE, ctBuild, ctMessages, parseValues, randomValues, viewText, type CTState } from './cartesian-tree';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const text = $derived(viewText[lang]);
	const EXAMPLE_TEXT = CT_EXAMPLE.join(' ');

	let raw = $state(EXAMPLE_TEXT);
	let input = $state(EXAMPLE_TEXT);
	let error = $state(false);
	const steps = $derived(collect(ctBuild(parseValues(input) ?? CT_EXAMPLE)));

	function apply(t = raw) {
		error = parseValues(t) === null;
		if (error) return;
		input = raw = t.trim();
	}
	function randomize() {
		apply(randomValues(Math.random).join(' '));
	}
</script>

<StepPlayer {steps} code={CT_CODE} messages={ctMessages} {lang} hashKey="ct" hashInput={input} onhashinput={(t) => apply(t)}>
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
	{#snippet visual(s: CTState)}
		<div class="cpv-stack">
			<CTView state={s} {lang} />
			<Legend {lang} items={text.legend} />
		</div>
	{/snippet}
</StepPlayer>
