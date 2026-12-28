<script lang="ts">
	import FieldError from '../kit/FieldError.svelte';
	import StepPlayer from '../kit/stepper/StepPlayer.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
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
	import { stripBracket as bracket, stripMarks, stripPointers as pointers, stripSubs, stripValues } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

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
					badX: 'x phải là số nguyên từ −999 đến 999.',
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
					badX: 'x must be a whole number from −999 to 999.',
					unsorted: 'The array must be sorted ascending (up to 16 integers).',
					predicate: 'good(i) = a[i] ≥ x',
				},
	);
	const codes: Record<Variant, string> = {
		first: extractFunction(firstTemplate, 'long long first_true('),
		last: extractFunction(lastTemplate, 'long long last_false('),
	};

	let values = $state([...EXAMPLE_VALUES]);
	let valuesText = $state(EXAMPLE_VALUES.join(', '));
	let inputError = $state(false);
	let variant = $state<Variant>('first');
	let x = $state(EXAMPLE_TARGET);

	/** An empty number field gives null, and 2.5 can be typed there: then the last valid x stays in use. */
	const xError = $derived(!Number.isInteger(x) || Math.abs(x) > 999);
	let target = $state(EXAMPLE_TARGET);
	$effect.pre(() => {
		if (!xError) target = x;
	});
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

	const hashInput = $derived([`${variant === 'first' ? 'f' : 'l'}.${target}`, values.join('.')]);
	/** Input of a shared link: `<f|l>.<x>~<values joined by .>`. */
	function restore(_: string, parts: string[] | null) {
		const [head = '', valuePart = ''] = parts ?? [];
		const parsed = parse(valuePart.replaceAll('.', ' '));
		if (parsed) {
			values = parsed;
			valuesText = parsed.join(', ');
			inputError = false;
		}
		const [kind, t] = head.split('.');
		if (kind === 'f' || kind === 'l') variant = kind === 'f' ? 'first' : 'last';
		if (Number.isInteger(Number(t))) {
			x = Number(t);
			if (!xError) target = x; // now, not in the effect above: the player clamps the shared step to these steps
		}
	}
</script>

<StepPlayer {steps} {code} {messages} {lang} hashKey="binary-search" {hashInput} onhashinput={restore}>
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
			<input type="number" bind:value={x} min="-999" max="999" step="1" aria-invalid={xError} aria-describedby={xError ? `${uid}-x-error` : undefined} />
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
		</div>
		{#if xError}<FieldError id={`${uid}-x-error`}>{text.badX}</FieldError>{/if}
		{#if inputError}<FieldError id={`${uid}-error`}>{text.unsorted}</FieldError>{/if}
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
</StepPlayer>

<style>
	.key {
		margin: 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
</style>
