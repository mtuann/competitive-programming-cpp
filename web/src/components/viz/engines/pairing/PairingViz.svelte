<script lang="ts" generics="I">
	/**
	 * pairing engine: interactive player. A page wraps it once per algorithm (functions cannot cross client:):
	 *   <PairingViz def={kuhnDef} {lang} />   inside a tiny KuhnViz.svelte, hydrated with client:visible.
	 */
	import FieldError from '../../kit/FieldError.svelte';
	import StepPlayer from '../../kit/stepper/StepPlayer.svelte';
	import { playerLabels } from '../../kit/labels';
	import { collect, type Lang } from '../../kit/types';
	import PairingStage from './PairingStage.svelte';
	import { tr, type LText, type PairingDef, type PairState } from './types';

	let { def, lang = 'en' }: { def: PairingDef<I>; lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	// svelte-ignore state_referenced_locally
	let input = $state<I>(def.example);
	// svelte-ignore state_referenced_locally
	let text = $state(def.format(def.example));
	let error = $state<LText | null>(null);
	const steps = $derived(collect(def.run(input), 2000));

	function validate(t: string): I | null {
		const r = def.parse(t);
		if (!r.ok) {
			error = r.error;
			return null;
		}
		error = null;
		return r.input;
	}
	function apply() {
		const g = validate(text);
		if (g) input = g;
	}
	function randomize() {
		const g = def.random(Math.random);
		input = g;
		text = def.format(g);
		error = null;
	}
	function example() {
		input = def.example;
		text = def.format(def.example);
		error = null;
	}
	function restore(raw: string) {
		const g = raw ? validate(raw) : null;
		if (!g) {
			error = null;
			return;
		}
		input = g;
		text = def.format(g);
	}
</script>

<StepPlayer {steps} code={def.code} messages={def.messages} {lang} hashKey={`pr-${def.key}`} hashInput={def.format(input)} onhashinput={restore}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{tr(def.inputLabel, lang)}</span>
			<input type="text" bind:value={text} aria-invalid={error !== null} aria-describedby={error !== null ? `${uid}-error` : undefined} spellcheck="false" autocomplete="off" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{tr(error, lang)}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: PairState)}
		<PairingStage state={s} legend={def.legend} {lang} sides={def.sides} title={def.title ? tr(def.title, lang) : undefined} leftLabel={def.leftLabel} rightLabel={def.rightLabel} />
	{/snippet}
</StepPlayer>
