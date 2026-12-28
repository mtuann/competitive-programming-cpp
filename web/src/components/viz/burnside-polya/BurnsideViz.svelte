<script lang="ts">
	/** Interactive Burnside count on the rotations of a small necklace: the template's burnside_orbits() line by line. */
	import FieldError from '../kit/FieldError.svelte';
	import StepPlayer from '../kit/stepper/StepPlayer.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import NecklaceView from './NecklaceView.svelte';
	import { CODE, EXAMPLE, LIMITS, VIEW_TEXT, burnsideSteps, messages, parseInput, type BurnsideState } from './burnside';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const text = $derived(VIEW_TEXT[lang]);
	const EX = `${EXAMPLE.n} ${EXAMPLE.m}`;

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);
	const steps = $derived(collect(burnsideSteps(parseInput(input) ?? EXAMPLE)));

	function apply(t = raw) {
		error = parseInput(t) === null;
		if (error) return;
		input = raw = t.trim();
	}
	function randomize() {
		const r = (k: number) => 1 + Math.floor(Math.random() * k);
		apply(`${1 + r(LIMITS.nMax - 1)} ${r(LIMITS.mMax)}`);
	}
</script>

<StepPlayer {steps} code={CODE} {messages} {lang} hashKey="burnside" hashInput={input} onhashinput={(t) => apply(t)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.input})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EX)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
	{#snippet visual(s: BurnsideState)}
		<div class="cpv-stack">
			<NecklaceView state={s} {lang} />
			<Legend {lang} items={text.legend} />
		</div>
	{/snippet}
</StepPlayer>
