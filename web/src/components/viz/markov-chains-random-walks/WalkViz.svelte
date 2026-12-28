<script lang="ts">
	/** Distribution of a random walk with an absorbing exit, step by step (dp-table engine), running walk_steps / step_distribution of templates/math/markov-chain.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, formatWalk, legend, LIMITS, messages, parseWalk, walkDist, WALK_T } from './markov';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: 'n, steps T, edges u-v; start 0, exit n − 1 (e.g. 4 6 0-1 1-3 3-0 0-2)',
			err: `Enter n in ${LIMITS.nMin}..${LIMITS.nMax}, T in 1..${LIMITS.tMax}, then distinct edges u-v with u ≠ v < n; vertex 0 needs an edge.`,
			note: 'Row t = the distribution after t steps of the walk from vertex 0 (fractions; 3 decimals when the denominator is long). The exit keeps its mass (P[exit][exit] = 1), so its column is P(T ≤ t) and the last column is P(T > t) = 1 − p[exit]. The expected hitting time is the sum of the last column over all t.',
		},
		vi: {
			input: 'n, số bước T, các cạnh u-v; xuất phát 0, lối ra n − 1 (ví dụ 4 6 0-1 1-3 3-0 0-2)',
			err: `Nhập n trong ${LIMITS.nMin}..${LIMITS.nMax}, T trong 1..${LIMITS.tMax}, rồi các cạnh u-v khác nhau với u ≠ v < n; đỉnh 0 phải có cạnh.`,
			note: 'Hàng t = phân phối sau t bước của bước đi ngẫu nhiên từ đỉnh 0 (phân số; 3 chữ số thập phân khi mẫu dài). Lối ra giữ khối lượng của nó (P[ra][ra] = 1), nên cột của nó là P(T ≤ t) và cột cuối là P(T > t) = 1 − p[ra]. Thời gian chạm kỳ vọng là tổng của cột cuối trên mọi t.',
		},
	};
	const text = $derived(T[lang]);
	const EX = formatWalk(EXAMPLE, WALK_T);
	let raw = $state(EX);
	let input = $state(parseWalk(EX)!);
	let error = $state(false);
	const steps = $derived(collect(walkDist(input.g, input.T, lang)));
	const hashInput = $derived(formatWalk(input.g, input.T).replace(/ /g, ','));

	function apply(s = raw) {
		const got = parseWalk(s);
		error = got === null;
		if (got) {
			input = got;
			raw = formatWalk(got.g, got.T);
		}
	}
	function restore(s: string) {
		const t = s.replace(/,/g, ' ');
		if (parseWalk(t)) apply(t);
	}
	function randomize() {
		const r = (m: number) => Math.floor(Math.random() * m);
		const n = 3 + r(3);
		const edges: string[] = [];
		const used = new Set<string>();
		const add = (a: number, b: number) => {
			const k = `${Math.min(a, b)}-${Math.max(a, b)}`;
			if (a !== b && !used.has(k)) used.add(k), edges.push(`${a}-${b}`);
		};
		for (let v = 1; v < n; v++) add(v, r(v)); // a random tree keeps every vertex reachable
		for (let t = r(3); t > 0; t--) add(r(n), r(n));
		apply(`${n} ${4 + r(4)} ${edges.join(' ')}`);
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="markov-walk" {hashInput} onhashinput={restore} note={text.note} legend={legend[lang]}>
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
</DpTable>
