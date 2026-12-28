<script lang="ts">
	/** Visualizer of the Continued Fractions And The Stern-Brocot Tree page: best_bounds(x, y, N, N) of the template, one row per run. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { EXAMPLE, MAX_N, MAX_XY, WALK_CODE, messages, walkSteps } from './stern-brocot';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: `N x y, with 1 ≤ N ≤ ${MAX_N} and 0 ≤ x, 1 ≤ y ≤ ${MAX_XY}`,
			err: `Give three integers N x y with 1 ≤ N ≤ ${MAX_N}, 0 ≤ x ≤ ${MAX_XY} and 1 ≤ y ≤ ${MAX_XY}.`,
			note: 'Each row is one run: R ×k moves lo to lo + k·hi, L ×k moves hi to hi + k·lo. The two middle columns are the limits on k from the target and from the box (numerators and denominators at most N); the star marks the one that decides.',
		},
		vi: {
			hint: `N x y, với 1 ≤ N ≤ ${MAX_N} và 0 ≤ x, 1 ≤ y ≤ ${MAX_XY}`,
			err: `Bạn cần nhập ba số nguyên N x y với 1 ≤ N ≤ ${MAX_N}, 0 ≤ x ≤ ${MAX_XY} và 1 ≤ y ≤ ${MAX_XY}.`,
			note: 'Mỗi hàng là một lượt chạy: R ×k đưa lo thành lo + k·hi, L ×k đưa hi thành hi + k·lo. Hai cột giữa là giới hạn của k do đích và do hộp (tử và mẫu không quá N); dấu sao đánh dấu giới hạn quyết định.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${EXAMPLE.n} ${EXAMPLE.x} ${EXAMPLE.y}`;

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): [number, number, number] | null {
		const v = s.trim().split(/[\s,/]+/).map(Number);
		if (v.length !== 3 || !v.every(Number.isInteger)) return null;
		const [n, x, y] = v;
		return n >= 1 && n <= MAX_N && x >= 0 && x <= MAX_XY && y >= 1 && y <= MAX_XY ? [n, x, y] : null;
	}
	const steps = $derived(collect(walkSteps(...(parse(input) ?? [EXAMPLE.n, EXAMPLE.x, EXAMPLE.y]))));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s.trim();
			raw = s.trim();
		}
	}
	function randomize() {
		const n = 5 + Math.floor(Math.random() * 200);
		const y = 1 + Math.floor(Math.random() * 5000);
		const x = Math.floor(Math.random() * 4 * y);
		apply(`${n} ${x} ${y}`);
	}
</script>

<DpTable {steps} code={WALK_CODE} {messages} {lang} hashKey="sbwalk" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EX)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
