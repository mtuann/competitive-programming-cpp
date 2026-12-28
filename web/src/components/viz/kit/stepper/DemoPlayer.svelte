<script lang="ts" generics="I, F">
	/**
	 * StepPlayer with a field-based input editor: one text box per `demo.fields` entry with validation,
	 * Run / Random / Example, and the share link `#<demo.id>=<field1>~<field2>~<step>`.
	 * The engine passes `draw`; `extraControls` adds page buttons (toggles, selects) after the editor.
	 */
	import type { Snippet } from 'svelte';
	import { playerLabels } from '../labels';
	import type { Lang, Step } from '../types';
	import FieldError from '../FieldError.svelte';
	import StepPlayer from './StepPlayer.svelte';
	import { fieldParts, partsToFields, stepsOf, type EngineDemo } from './demo';

	interface Props {
		demo: EngineDemo<I, F>;
		lang?: Lang;
		/** Initial input (defaults to demo.example). */
		input?: I;
		/** Hide the input editor (the visual still plays). */
		readonly?: boolean;
		/** Draws one frame (the engine's view). */
		draw: Snippet<[F, Step<F>]>;
		extraControls?: Snippet;
	}
	let { demo, lang = 'en', input, readonly = false, draw, extraControls }: Props = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	// svelte-ignore state_referenced_locally
	const start: I = input ?? demo.example;
	let current = $state<I>(start);
	// svelte-ignore state_referenced_locally
	let raw = $state<Record<string, string>>(demo.format(start));
	let error = $state('');

	const steps = $derived(stepsOf(demo, current, lang));
	const hashInput = $derived(fieldParts(demo.fields, demo.format(current)));

	function setInput(value: I) {
		current = value;
		raw = demo.format(value);
		error = '';
	}
	function apply() {
		const parsed = demo.parse({ ...raw });
		if (parsed.ok) {
			current = parsed.value;
			error = '';
		} else error = parsed.error;
	}
	function restore(_: string, parts: string[] | null) {
		const got = partsToFields(demo.fields, parts);
		const parsed = got && demo.parse(got);
		if (parsed && parsed.ok) setInput(parsed.value);
	}
	const errorText = $derived(error ? (demo.errors[lang][error] ?? labels.invalidInput) : '');
</script>

<StepPlayer {steps} code={demo.code} messages={demo.messages} {lang} hashKey={demo.id} {hashInput} onhashinput={restore} {readonly}>
	{#snippet controls()}
		{#each demo.fields as f (f.key)}
			<label class="cpv-field" class:narrow={f.size === 'narrow'} class:grow={f.size !== 'narrow'}>
				<span>{f.label[lang]}{#if f.hint}&nbsp;({f.hint[lang]}){/if}</span>
				<input
					type="text"
					bind:value={raw[f.key]}
					aria-invalid={error !== ''}
					aria-describedby={error !== '' ? `${uid}-error` : undefined}
					spellcheck="false"
					autocomplete="off"
					onkeydown={(e) => e.key === 'Enter' && apply()}
				/>
			</label>
		{/each}
		{#if extraControls}{@render extraControls()}{/if}
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={() => setInput(demo.random(Math.random))}>{labels.random}</button>
			<button type="button" onclick={() => setInput(demo.example)}>{labels.example}</button>
		</div>
		{#if errorText}<FieldError id={`${uid}-error`}>{errorText}</FieldError>{/if}
	{/snippet}
	{#snippet visual(s: F, step: Step<F>)}{@render draw(s, step)}{/snippet}
</StepPlayer>
