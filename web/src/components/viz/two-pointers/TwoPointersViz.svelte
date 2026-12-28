<script lang="ts">
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/foundations/two-pointers-variable-window.cpp?raw';
	import { EXAMPLE_LIMIT, EXAMPLE_VALUES, extractLoop, messages, slidingWindow, type TwoPointersState } from './two-pointers';
	import { decodeText, shareUrl } from '../kit/stepper/hash';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					limit: 'Giới hạn K',
					valuesHint: 'số nguyên không âm, tối đa 16 số',
					array: 'Mảng đầu vào',
					window: 'cửa sổ hợp lệ',
					over: 'tổng vượt K',
					added: 'vừa thêm a[r]',
					gone: 'đã rời cửa sổ',
					best: 'cửa sổ tốt nhất',
					invalid: 'Cần 1–16 số nguyên trong khoảng 0..99 (thuật toán chỉ đúng khi không có số âm).',
					bestLabel: 'kỷ lục',
				}
			: {
					limit: 'Limit K',
					valuesHint: 'nonnegative integers, up to 16 numbers',
					array: 'Input array',
					window: 'valid window',
					over: 'sum exceeds K',
					added: 'just added a[r]',
					gone: 'left the window',
					best: 'best window',
					invalid: 'Enter 1–16 integers in 0..99 (the method needs nonnegative values).',
					bestLabel: 'best',
				},
	);
	const code = extractLoop(template);
	const HASH_KEY = '#two-pointers=';

	let values = $state([...EXAMPLE_VALUES]);
	let valuesText = $state(EXAMPLE_VALUES.join(', '));
	let inputError = $state(false);
	let limitInput = $state(EXAMPLE_LIMIT);
	let startIndex = $state(0);
	// Player honors initialIndex only for its first steps, so remount it once the hash has been read.
	let playerKey = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const limit = $derived(Number.isFinite(limitInput) ? Math.max(0, Math.min(999, Math.trunc(limitInput))) : 0);
	const steps = $derived(collect(slidingWindow(values, limit, code)));

	function parse(raw: string): number[] | null {
		const parsed = raw
			.split(/[\s,;.]+/)
			.filter(Boolean)
			.map(Number);
		if (parsed.length === 0 || parsed.length > 16) return null;
		if (parsed.some((v) => !Number.isInteger(v) || v < 0 || v > 99)) return null;
		return parsed;
	}
	function applyValues() {
		const parsed = parse(valuesText);
		inputError = parsed === null;
		if (parsed) values = parsed;
	}
	function randomize() {
		const size = 8 + Math.floor(Math.random() * 5);
		values = Array.from({ length: size }, () => 1 + Math.floor(Math.random() * 5));
		valuesText = values.join(', ');
		limitInput = 5 + Math.floor(Math.random() * 6);
		inputError = false;
	}
	function example() {
		values = [...EXAMPLE_VALUES];
		valuesText = values.join(', ');
		limitInput = EXAMPLE_LIMIT;
		inputError = false;
	}

	function encode(index: number) {
		return `${HASH_KEY}${limit}~${values.join('.')}~${index}`;
	}
	async function share() {
		const url = shareUrl(encode(currentIndex));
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
		const [limitPart, valuePart, stepPart] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		const parsed = parse(valuePart ?? '');
		if (parsed) {
			values = parsed;
			valuesText = parsed.join(', ');
		}
		const k = Number(limitPart);
		if (Number.isInteger(k) && k >= 0 && k <= 999) limitInput = k;
		startIndex = Math.max(0, Math.trunc(Number(stepPart)) || 0);
		playerKey += 1;
	});

	function marks(s: TwoPointersState): Record<number, Mark | undefined> {
		const out: Record<number, Mark | undefined> = {};
		const n = s.a.length;
		if (s.phase === 'done') {
			for (let i = 0; i < n; i++) out[i] = s.bestRange && i >= s.bestRange[0] && i <= s.bestRange[1] ? 'done' : 'muted';
			return out;
		}
		const over = s.sum > s.limit;
		for (let i = 0; i < n; i++) {
			if (i < s.l) out[i] = 'muted';
			else if (i <= s.r) out[i] = over ? 'bad' : s.phase === 'best' && s.improved ? 'done' : 'range';
		}
		if (s.phase === 'add') out[s.r] = 'active';
		return out;
	}
	function pointers(s: TwoPointersState) {
		const out: { at: number; label: string }[] = [];
		if (s.phase === 'done') return out;
		if (s.l < s.a.length) out.push({ at: s.l, label: 'l' });
		if (s.r >= 0) out.push({ at: s.r, label: 'r' });
		return out;
	}
	function bracket(s: TwoPointersState): [number, number] | null {
		if (s.phase === 'done') return s.bestRange;
		return s.r >= 0 && s.l <= s.r ? [s.l, s.r] : null;
	}
	function bracketLabel(s: TwoPointersState) {
		if (s.phase === 'done') return `${text.bestLabel} = ${s.best}`;
		return `sum = ${s.sum} ${s.sum > s.limit ? '>' : '≤'} ${s.limit}`;
	}
</script>

{#key playerKey}
<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field narrow">
			<span>{text.limit}</span>
			<input type="number" bind:value={limitInput} min="0" max="999" />
		</label>
		<label class="cpv-field grow">
			<span>{labels.input} ({text.valuesHint})</span>
			<input
				type="text"
				bind:value={valuesText}
				aria-invalid={inputError}
				aria-describedby={inputError ? `${uid}-error` : undefined}
				onkeydown={(e) => e.key === 'Enter' && applyValues()}
			/>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={applyValues}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{text.invalid}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: TwoPointersState)}
		<div class="cpv-stack">
			<ArrayStrip
				title={text.array}
				values={s.a}
				marks={marks(s)}
				pointers={pointers(s)}
				bracket={bracket(s)}
				bracketLabel={bracketLabel(s)}
			/>
			<p class="stats">
				<span>K = <b>{s.limit}</b></span>
				<span>current_sum = <b class:over={s.sum > s.limit}>{s.sum}</b></span>
				<span>best = <b>{s.best}</b>{#if s.bestRange}&nbsp;[{s.bestRange[0]}, {s.bestRange[1]}]{/if}</span>
			</p>
			<Legend
				{lang}
				items={[
					{ mark: 'range', label: text.window },
					{ mark: 'active', label: text.added },
					{ mark: 'bad', label: text.over },
					{ mark: 'muted', label: text.gone },
					{ mark: 'done', label: text.best },
				]}
			/>
		</div>
	{/snippet}
</Player>
{/key}

<style>
	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		margin: 0;
		font-family: var(--sl-font-mono);
		font-size: var(--sl-text-sm);
		color: var(--sl-color-gray-2);
	}
	.stats b {
		color: var(--sl-color-white);
	}
	.stats b.over {
		color: var(--cp-mark-bad-ink);
	}
</style>
