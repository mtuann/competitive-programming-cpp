<script lang="ts">
	import { onMount } from 'svelte';
	import Player from '../kit/Player.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import firstTemplate from '../../../../../templates/foundations/binary-search-first-true.cpp?raw';
	import lastTemplate from '../../../../../templates/foundations/binary-search-last-false.cpp?raw';
	import {
		EXAMPLE_TARGET,
		EXAMPLE_VALUES,
		extractFunction,
		messages,
		search,
		type BinarySearchState,
		type Variant,
	} from './binary-search';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					variant: 'Bài toán',
					first: 'Vị trí đầu tiên a[i] ≥ x (first_true)',
					last: 'Vị trí cuối cùng a[i] < x (last_false)',
					valuesHint: 'mảng đã sắp xếp tăng dần, tối đa 16 số',
					array: 'Mảng đã sắp xếp',
					good: 'đúng', bad: 'sai', virtual: 'vị trí ảo l = −1 và r = n (không bao giờ được đọc)',
					range: 'vùng còn chứa đáp án',
					mid: 'mid đang thử',
					discarded: 'đã loại',
					answer: 'đáp án',
					unsorted: 'Mảng phải được sắp xếp tăng dần (tối đa 16 số nguyên).',
					predicate: 'good(i) = a[i] ≥ x',
				}
			: {
					variant: 'Task',
					first: 'First index with a[i] ≥ x (first_true)',
					last: 'Last index with a[i] < x (last_false)',
					valuesHint: 'sorted ascending, up to 16 numbers',
					array: 'Sorted array',
					good: 'good', bad: 'bad', virtual: 'virtual indices l = −1 and r = n (never read)',
					range: 'answer still inside',
					mid: 'mid being probed',
					discarded: 'discarded',
					answer: 'answer',
					unsorted: 'The array must be sorted ascending (up to 16 integers).',
					predicate: 'good(i) = a[i] ≥ x',
				},
	);
	const codes: Record<Variant, string> = {
		first: extractFunction(firstTemplate, 'long long first_true('),
		last: extractFunction(lastTemplate, 'long long last_false('),
	};
	const HASH_KEY = '#binary-search=';

	let values = $state([...EXAMPLE_VALUES]);
	let valuesText = $state(EXAMPLE_VALUES.join(', '));
	let inputError = $state(false);
	let variant = $state<Variant>('first');
	let x = $state(EXAMPLE_TARGET);
	let startIndex = $state(0);
	// Player honours initialIndex only for its first steps, so remount it once the hash has been read.
	let playerKey = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const target = $derived(Number.isFinite(x) ? Math.max(-999, Math.min(999, Math.trunc(x))) : 0);
	const code = $derived(codes[variant]);
	const steps = $derived(collect(search(values, target, variant, code)));

	function parse(raw: string): number[] | null {
		const parsed = raw
			.split(/[\s,;.]+/)
			.filter(Boolean)
			.map(Number);
		if (parsed.length === 0 || parsed.length > 16) return null;
		if (parsed.some((v) => !Number.isInteger(v) || Math.abs(v) > 999)) return null;
		if (parsed.some((v, k) => k > 0 && v < parsed[k - 1])) return null;
		return parsed;
	}
	function applyValues() {
		const parsed = parse(valuesText);
		inputError = parsed === null;
		if (parsed) values = parsed;
	}
	function randomize() {
		const size = 8 + Math.floor(Math.random() * 7);
		const next: number[] = [];
		let v = Math.floor(Math.random() * 4);
		for (let k = 0; k < size; k++) {
			next.push(v);
			v += Math.random() < 0.25 ? 0 : 1 + Math.floor(Math.random() * 4);
		}
		values = next;
		valuesText = next.join(', ');
		x = next[Math.floor(Math.random() * size)] + (Math.random() < 0.3 ? 1 : 0);
		inputError = false;
	}
	function example() {
		values = [...EXAMPLE_VALUES];
		valuesText = values.join(', ');
		x = EXAMPLE_TARGET;
		variant = 'first';
		inputError = false;
	}

	function encode(index: number) {
		return `${HASH_KEY}${variant === 'first' ? 'f' : 'l'}.${target}~${values.join('.')}~${index}`;
	}
	async function share() {
		const url = `${location.origin}${location.pathname}${encode(currentIndex)}`;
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
		const [head, valuePart, stepPart] = decodeURIComponent(location.hash.slice(HASH_KEY.length)).split('~');
		const parsed = parse((valuePart ?? '').replaceAll('.', ' '));
		if (parsed) {
			values = parsed;
			valuesText = parsed.join(', ');
		}
		const [kind, t] = (head ?? '').split('.');
		if (kind === 'f' || kind === 'l') variant = kind === 'f' ? 'first' : 'last';
		if (Number.isInteger(Number(t))) x = Number(t);
		startIndex = Math.max(0, Math.trunc(Number(stepPart)) || 0);
		playerKey += 1;
	});

	/** Strip position p shows index p - 1: position 0 is the virtual −∞ cell, position n + 1 the virtual +∞ cell. */
	function stripValues(s: BinarySearchState) {
		return ['−∞', ...s.a, '+∞'];
	}
	function stripSubs(s: BinarySearchState) {
		const n = s.a.length;
		return Array.from({ length: n + 2 }, (_, p) => {
			const i = p - 1;
			if (i === -1) return '✗';
			if (i === n) return '✓';
			return i in s.checked ? (s.checked[i] ? '✓' : '✗') : undefined;
		});
	}
	function stripMarks(s: BinarySearchState): Record<number, Mark | undefined> {
		const n = s.a.length;
		const marks: Record<number, Mark | undefined> = {};
		// first_true keeps the answer in (l, r]; last_false keeps it in [l, r)
		const lo = s.variant === 'first' ? s.l + 1 : s.l;
		const hi = s.variant === 'first' ? s.r : s.r - 1;
		for (let i = -1; i <= n; i++) {
			if (s.answer !== null) marks[i + 1] = i === s.answer ? 'done' : 'muted';
			else if (i === s.mid) marks[i + 1] = 'active';
			else marks[i + 1] = i >= lo && i <= hi ? 'range' : 'muted';
		}
		return marks;
	}
	function bracket(s: BinarySearchState): [number, number] | null {
		if (s.answer !== null) return null;
		return s.variant === 'first' ? [s.l + 2, s.r + 1] : [s.l + 1, s.r];
	}
	function pointers(s: BinarySearchState) {
		const out = [
			{ at: s.l + 1, label: 'l' },
			{ at: s.r + 1, label: 'r' },
		];
		if (s.mid !== null) out.push({ at: s.mid + 1, label: 'mid' });
		return out;
	}
</script>

{#key playerKey}
<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field">
			<span>{text.variant}</span>
			<select bind:value={variant}>
				<option value="first">{text.first}</option>
				<option value="last">{text.last}</option>
			</select>
		</label>
		<label class="cpv-field narrow">
			<span>x</span>
			<input type="number" bind:value={x} min="-999" max="999" />
		</label>
		<label class="cpv-field grow">
			<span>{labels.input} ({text.valuesHint})</span>
			<input
				type="text"
				bind:value={valuesText}
				aria-invalid={inputError}
				onkeydown={(e) => e.key === 'Enter' && applyValues()}
			/>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={applyValues}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<p class="cpv-error">{text.unsorted}</p>{/if}
	{/snippet}

	{#snippet visual(s: BinarySearchState)}
		<div class="cpv-stack">
			<ArrayStrip
				title={text.array}
				values={stripValues(s)}
				subs={stripSubs(s)}
				marks={stripMarks(s)}
				indexBase={-1}
				pointers={pointers(s)}
				bracket={bracket(s)}
				bracketLabel={s.variant === 'first' ? '(l, r]' : '[l, r)'}
			/>
			<Legend
				{lang}
				items={[
					{ mark: 'range', label: text.range },
					{ mark: 'active', label: text.mid },
					{ mark: 'muted', label: text.discarded },
					{ mark: 'done', label: text.answer },
				]}
			/>
			<p class="key"><code>good(i) = a[i] ≥ {s.x}</code> · ✓ {text.good} · ✗ {text.bad} · −∞ / +∞: {text.virtual}</p>
		</div>
	{/snippet}
</Player>
{/key}

<style>
	.key {
		margin: 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-3);
	}
</style>
