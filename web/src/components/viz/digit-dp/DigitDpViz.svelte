<script lang="ts">
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import DigitDpView from './DigitDpView.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/dp/digit-dp-skeleton.cpp?raw';
	import { digitDp, EXAMPLE_BOUND, EXAMPLE_RULE, extractCode, messages, type DigitDpState, type Rule } from './digit-dp';
	import { decodeText, shareUrl } from '../kit/stepper/hash';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: { rule: 'Count numbers that…', adj: 'no equal adjacent digits', all: 'any number (allowed() returns true)', bound: 'Upper bound x (1 – 9999)' },
		vi: { rule: 'Đếm các số…', adj: 'không có 2 chữ số kề nhau bằng nhau', all: 'mọi số (allowed() luôn đúng)', bound: 'Cận trên x (1 – 9999)' },
	};
	const text = $derived(T[lang]);
	const HASH_KEY = '#digit-dp=';

	let rule = $state<Rule>(EXAMPLE_RULE);
	let bound = $state(EXAMPLE_BOUND);
	let boundText = $state(EXAMPLE_BOUND);
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const code = $derived(extractCode(template, rule));
	const steps = $derived(collect(digitDp(bound, rule, code)));

	const valid = (t: string) => /^[1-9]\d{0,3}$/.test(t);
	function apply() {
		const t = boundText.trim();
		if (!valid(t)) {
			inputError = true;
			return;
		}
		inputError = false;
		bound = t;
	}
	function randomize() {
		bound = String(100 + Math.floor(Math.random() * 900));
		boundText = bound;
		inputError = false;
	}
	function example() {
		bound = EXAMPLE_BOUND;
		boundText = bound;
		rule = EXAMPLE_RULE;
		inputError = false;
	}
	async function share() {
		const url = shareUrl(`${HASH_KEY}${rule}.${bound}~${currentIndex}`);
		history.replaceState(null, '', url);
		try {
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			/* clipboard may be unavailable; the URL bar still has the link */
		}
	}
	onMount(() => {
		if (!location.hash.startsWith(HASH_KEY)) return;
		const [head, stepPart] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		const [r, b] = (head ?? '').split('.');
		if (r === 'adj' || r === 'all') rule = r;
		if (b && valid(b)) {
			bound = b;
			boundText = b;
		}
		startIndex = Number(stepPart) || 0;
	});

</script>

<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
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
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{labels.invalidInput}: 1 – 9999</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: DigitDpState)}
		<DigitDpView {s} {lang} {rule} />
	{/snippet}
</Player>

<style>
	.rule {
		min-width: 0;
		max-width: 100%;
	}
	.rule select {
		max-width: 100%;
	}
</style>
