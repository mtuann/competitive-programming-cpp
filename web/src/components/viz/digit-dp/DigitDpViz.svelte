<script lang="ts">
	import FieldError from '../kit/FieldError.svelte';
	import StepPlayer from '../kit/stepper/StepPlayer.svelte';
	import DigitDpView from './DigitDpView.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/dp/digit-dp-skeleton.cpp?raw';
	import { digitDp, EXAMPLE_BOUND, EXAMPLE_RULE, extractCode, messages, type DigitDpState, type Rule } from './digit-dp';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: { rule: 'Count numbers that…', adj: 'no equal adjacent digits', all: 'any number (allowed() returns true)', bound: 'Upper bound x (1 – 9999)' },
		vi: { rule: 'Đếm các số…', adj: 'không có 2 chữ số kề nhau bằng nhau', all: 'mọi số (allowed() luôn đúng)', bound: 'Cận trên x (1 – 9999)' },
	};
	const text = $derived(T[lang]);

	let rule = $state<Rule>(EXAMPLE_RULE);
	let bound = $state(EXAMPLE_BOUND);
	let boundText = $state(EXAMPLE_BOUND);
	let inputError = $state(false);

	const code = $derived(extractCode(template, rule));
	const steps = $derived(collect(digitDp(bound, rule, code)));

	const valid = (t: string) => /^[1-9]\d{0,3}$/.test(t);
	function apply() {
		const t = boundText.trim();
		if (!valid(t)) {
			inputError = true;
			return;
		}
		setBound(t);
	}
	function setBound(b: string) {
		bound = b;
		boundText = b;
		inputError = false;
	}
	function randomize() {
		setBound(String(100 + Math.floor(Math.random() * 900)));
	}
	function example() {
		setBound(EXAMPLE_BOUND);
		rule = EXAMPLE_RULE;
	}
	/** Input of a shared link: `<rule>.<bound>`. */
	function restore(shared: string) {
		const [r, b] = shared.split('.');
		if (r === 'adj' || r === 'all') rule = r;
		if (b && valid(b)) setBound(b);
	}
</script>

<StepPlayer {steps} {code} {messages} {lang} hashKey="digit-dp" hashInput={`${rule}.${bound}`} onhashinput={restore}>
	{#snippet controls()}
		<label class="cpv-field rule">
			<span>{text.rule}</span>
			<select bind:value={rule}>
				<option value="adj">{text.adj}</option>
				<option value="all">{text.all}</option>
			</select>
		</label>
		<label class="cpv-field narrow">
			<span>{text.bound}</span>
			<input
				type="text"
				inputmode="numeric"
				bind:value={boundText}
				aria-invalid={inputError}
				aria-describedby={inputError ? `${uid}-error` : undefined}
				onkeydown={(e) => e.key === 'Enter' && apply()}
			/>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{labels.invalidInput}: 1 – 9999</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: DigitDpState)}
		<DigitDpView {s} {lang} {rule} />
	{/snippet}
</StepPlayer>

<style>
	.rule {
		min-width: 0;
		max-width: 100%;
	}
	.rule select {
		max-width: 100%;
	}
</style>
