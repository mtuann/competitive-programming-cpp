<script lang="ts">
	/** Gallery demo for the dp-table engine: knapsack, LCS, coin change with input, Random, Example, share link. */
	import { collect, type Lang } from '../../kit/types';
	import { playerLabels } from '../../kit/labels';
	import type { LegendItems } from '../../kit/stepper/figure';
	import FieldError from '../../kit/FieldError.svelte';
	import DpTable from './DpTable.svelte';
	import {
		COIN_CODE,
		COIN_EXAMPLE,
		coinChange,
		coinMessages,
		KNAPSACK_CODE,
		KNAPSACK_EXAMPLE,
		knapsack,
		knapsackMessages,
		LCS_CODE,
		LCS_EXAMPLE,
		lcs,
		lcsMessages,
	} from './demos';

	type Demo = 'knapsack' | 'lcs' | 'coin';
	interface Props {
		demo?: Demo;
		lang?: Lang;
		hashKey?: string;
		/** Legend entries (bare marks get the engine text); default lists the marks the steps use. */
		legend?: LegendItems;
		/** Text under the table; default explains the demo's rows and columns. */
		note?: string;
	}
	let { demo = 'knapsack', lang = 'en', hashKey, legend, note }: Props = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			knapsack: { hint: 'items as w/v, then W (e.g. 2/3 3/4 4/5 ; 5)', err: '1–4 items with w, v in 1..9 and W in 0..8.' },
			lcs: { hint: 'two strings of A–Z, up to 7 letters (e.g. ABCBDA BDCAB)', err: 'Two words of 1–7 capital letters.' },
			coin: { hint: 'coins, then the total (e.g. 1 3 4 ; 6)', err: '1–4 distinct coins in 1..9 and a total in 1..12.' },
			note: {
				knapsack: 'Rows: items i (weight/value); columns: capacity j. Each cell reads the cell above (skip) and one cell up-left (take).',
				lcs: 'Rows: prefix of a; columns: prefix of b. A match reads the diagonal; otherwise up and left.',
				coin: 'One row: dp[x] for every total x. Each arc is one coin c read from dp[x − c].',
			},
		},
		vi: {
			knapsack: { hint: 'các món dạng w/v, rồi W (ví dụ 2/3 3/4 4/5 ; 5)', err: '1–4 món với w, v trong 1..9 và W trong 0..8.' },
			lcs: { hint: 'hai xâu chữ in hoa, tối đa 7 chữ (ví dụ ABCBDA BDCAB)', err: 'Hai từ gồm 1–7 chữ cái in hoa.' },
			coin: { hint: 'các đồng xu, rồi tổng cần trả (ví dụ 1 3 4 ; 6)', err: '1–4 đồng xu khác nhau trong 1..9 và tổng trong 1..12.' },
			note: {
				knapsack: 'Hàng: món thứ i (khối lượng/giá trị); cột: sức chứa j. Mỗi ô đọc ô ngay trên (bỏ) và một ô chéo trái phía trên (lấy).',
				lcs: 'Hàng: tiền tố của a; cột: tiền tố của b. Khi khớp, ô đọc đường chéo; nếu không thì đọc ô trên và ô trái.',
				coin: 'Một hàng: dp[x] cho mọi tổng x. Mỗi cung là một đồng c, đọc từ dp[x − c].',
			},
		},
	};
	const text = $derived(T[lang]);
	const EXAMPLES: Record<Demo, string> = {
		knapsack: `${KNAPSACK_EXAMPLE.w.map((w, k) => `${w}/${KNAPSACK_EXAMPLE.v[k]}`).join(' ')} ; ${KNAPSACK_EXAMPLE.W}`,
		lcs: `${LCS_EXAMPLE.a} ${LCS_EXAMPLE.b}`,
		coin: `${COIN_EXAMPLE.coins.join(' ')} ; ${COIN_EXAMPLE.X}`,
	};

	// svelte-ignore state_referenced_locally
	let raw = $state(EXAMPLES[demo]);
	// svelte-ignore state_referenced_locally
	let input = $state(EXAMPLES[demo]);
	let error = $state(false);

	const ints = (s: string) => s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	function parse(s: string) {
		if (demo === 'lcs') {
			const words = s.trim().toUpperCase().split(/\s+/);
			if (words.length !== 2 || words.some((w) => !/^[A-Z]{1,7}$/.test(w))) return null;
			return () => collect(lcs(words[0], words[1]));
		}
		const [left, right] = s.split(';');
		if (right === undefined) return null;
		const total = Number(right.trim());
		if (demo === 'knapsack') {
			const items = left.trim().split(/\s+/).filter(Boolean).map((p) => p.split('/').map(Number));
			if (items.length < 1 || items.length > 4 || !Number.isInteger(total) || total < 0 || total > 8) return null;
			if (items.some((p) => p.length !== 2 || p.some((x) => !Number.isInteger(x) || x < 1 || x > 9))) return null;
			return () => collect(knapsack(items.map((p) => p[0]), items.map((p) => p[1]), total));
		}
		const coins = ints(left);
		if (coins.length < 1 || coins.length > 4 || new Set(coins).size !== coins.length) return null;
		if (coins.some((c) => !Number.isInteger(c) || c < 1 || c > 9) || !Number.isInteger(total) || total < 1 || total > 12) return null;
		return () => collect(coinChange(coins, total));
	}
	const steps = $derived((parse(input) ?? parse(EXAMPLES[demo])!)());
	const code = $derived(demo === 'knapsack' ? KNAPSACK_CODE : demo === 'lcs' ? LCS_CODE : COIN_CODE);
	const messages = $derived(demo === 'knapsack' ? knapsackMessages : demo === 'lcs' ? lcsMessages : coinMessages);

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		if (demo === 'knapsack') {
			const n = 2 + r(3);
			apply(`${Array.from({ length: n }, () => `${1 + r(4)}/${1 + r(9)}`).join(' ')} ; ${3 + r(4)}`);
		} else if (demo === 'lcs') {
			const word = () => Array.from({ length: 3 + r(4) }, () => 'ABCD'[r(4)]).join('');
			apply(`${word()} ${word()}`);
		} else {
			const coins = [...new Set([1 + r(3), 2 + r(4), 3 + r(5)])].sort((a, b) => a - b);
			apply(`${coins.join(' ')} ; ${5 + r(6)}`);
		}
	}
</script>

<DpTable
	{steps}
	{code}
	{messages}
	{lang}
	hashKey={hashKey ?? `dp-${demo}`}
	hashInput={input}
	onhashinput={(s) => apply(s)}
	note={note ?? text.note[demo]}
	{legend}
>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text[demo].hint})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLES[demo])}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text[demo].err}</FieldError>{/if}
	{/snippet}
</DpTable>
