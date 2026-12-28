<script lang="ts">
	/** Gallery demo for the bits engine: submask enumeration, Fenwick lowbit walk, SOS DP over n = 3 bits. */
	import { collect, type Lang } from '../../kit/types';
	import { playerLabels } from '../../kit/labels';
	import bitTricks from '../../../../../../templates/foundations/bit-tricks.cpp?raw';
	import fenwick from '../../../../../../templates/data-structures/fenwick-point-prefix.cpp?raw';
	import sosTemplate from '../../../../../../templates/dp/sos-dp-zeta.cpp?raw';
	import FieldError from '../../kit/FieldError.svelte';
	import Bits from './Bits.svelte';
	import {
		extractAdd,
		extractSos,
		extractSubmask,
		extractSumPrefix,
		lowbitMessages,
		lowbitWalk,
		SOS_EXAMPLE,
		sos,
		sosMessages,
		submaskMessages,
		submasks,
	} from './demos';

	type Demo = 'submask' | 'lowbit' | 'sos';
	let { demo = 'submask', lang = 'en', hashKey }: { demo?: Demo; lang?: Lang; hashKey?: string } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const CODE = { submask: extractSubmask(bitTricks), query: extractSumPrefix(fenwick), update: extractAdd(fenwick), sos: extractSos(sosTemplate) };
	const T = {
		en: {
			submask: { hint: 'mask (1–31)', err: 'mask must be an integer from 1 to 31.' },
			lowbit: { hint: 'idx (1–31)', err: 'idx must be an integer from 1 to 31.' },
			sos: { hint: '8 values f[0..7] (0–9)', err: 'Exactly 8 integers from 0 to 9.' },
			query: 'sum_prefix (go down)',
			update: 'add (go up, n = 31)',
			mode: 'Loop',
		},
		vi: {
			submask: { hint: 'mask (1–31)', err: 'mask phải là số nguyên từ 1 đến 31.' },
			lowbit: { hint: 'idx (1–31)', err: 'idx phải là số nguyên từ 1 đến 31.' },
			sos: { hint: '8 giá trị f[0..7] (0–9)', err: 'Cần đúng 8 số nguyên từ 0 đến 9.' },
			query: 'sum_prefix (đi xuống)',
			update: 'add (đi lên, n = 31)',
			mode: 'Vòng lặp',
		},
	};
	const text = $derived(T[lang]);
	const EXAMPLES: Record<Demo, string> = { submask: '11', lowbit: '13', sos: SOS_EXAMPLE.join(' ') };

	// svelte-ignore state_referenced_locally
	let raw = $state(EXAMPLES[demo]);
	// svelte-ignore state_referenced_locally
	let input = $state(EXAMPLES[demo]);
	let mode = $state<'query' | 'update'>('query');
	let error = $state(false);

	const ints = (s: string) => s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	function parse(s: string) {
		if (demo === 'sos') {
			const v = ints(s);
			return v.length === 8 && v.every((x) => Number.isInteger(x) && x >= 0 && x <= 9) ? () => collect(sos(v, 3, CODE.sos)) : null;
		}
		const x = Number(s.trim());
		if (!Number.isInteger(x) || x < 1 || x > 31) return null;
		if (demo === 'submask') return () => collect(submasks(x, x < 16 ? 4 : 5, CODE.submask));
		return () => collect(lowbitWalk(x, 5, mode === 'query' ? CODE.query : CODE.update, mode, 31));
	}
	const steps = $derived((parse(input) ?? parse(EXAMPLES[demo])!)());
	const code = $derived(demo === 'submask' ? CODE.submask : demo === 'sos' ? CODE.sos : mode === 'query' ? CODE.query : CODE.update);
	const messages = $derived(demo === 'submask' ? submaskMessages : demo === 'sos' ? sosMessages : lowbitMessages);

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		if (demo === 'sos') apply(Array.from({ length: 8 }, () => r(10)).join(' '));
		else apply(String(1 + r(31)));
	}
	function onhashinput(s: string) {
		const [body, flag] = s.split('|');
		if (demo === 'lowbit') mode = flag === 'u' ? 'update' : 'query';
		apply(body);
	}
</script>

<Bits
	{steps}
	{code}
	{messages}
	{lang}
	hashKey={hashKey ?? `bits-${demo}`}
	hashInput={demo === 'lowbit' ? `${input}|${mode === 'update' ? 'u' : 'q'}` : input}
	{onhashinput}
>
	{#snippet controls()}
		{#if demo === 'lowbit'}
			<label class="cpv-field">
				<span>{text.mode}</span>
				<select bind:value={mode}>
					<option value="query">{text.query}</option>
					<option value="update">{text.update}</option>
				</select>
			</label>
		{/if}
		<label class="cpv-field" class:narrow={demo !== 'sos'} class:grow={demo === 'sos'}>
			<span>{text[demo].hint}</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLES[demo])}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text[demo].err}</FieldError>{/if}
	{/snippet}
</Bits>
