<script lang="ts">
	/** Bottom-up min-coins table (dp-table engine) running min_coins_table of templates/dp/min-coins.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { coinTable, EXAMPLE, parseCoins, TABLE_CODE, tableMessages } from './min-coins';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: { coins: 'Coin values (1–4 integers in 1..9)', x: 'Total x (0..12)', err: 'Enter 1–4 coin values from 1 to 9 and a total x from 0 to 12.', note: 'One row: dp[x] for x = 0..X. Gray cells are not final yet; the blue cells are the dp[x − c] the loop reads, the green arrow is the best last coin.' },
		vi: { coins: 'Mệnh giá (1–4 số nguyên trong 1..9)', x: 'Tổng x (0..12)', err: 'Nhập 1–4 mệnh giá từ 1 đến 9 và tổng x từ 0 đến 12.', note: 'Một hàng: dp[x] với x = 0..X. Ô xám chưa chốt; ô xanh dương là các dp[x − c] vòng lặp đọc, mũi tên xanh lá là đồng cuối tốt nhất.' },
	};
	const text = $derived(T[lang]);
	let rawC = $state(EXAMPLE.coins.join(' '));
	let rawX = $state(String(EXAMPLE.X));
	let input = $state({ ...EXAMPLE });
	let error = $state(false);
	const steps = $derived(collect(coinTable(input.coins, input.X, lang)));
	const hashInput = $derived(`${input.coins.join(',')}|${input.X}`);

	function apply(c = rawC, x = rawX) {
		const got = parseCoins(c, x, 12);
		error = got === null;
		if (got) {
			input = got;
			rawC = got.coins.join(' ');
			rawX = String(got.X);
		}
	}
	function restore(s: string) {
		const [c = '', x = ''] = s.split('|');
		if (parseCoins(c.replace(/,/g, ' '), x, 12)) apply(c.replace(/,/g, ' '), x);
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 2 + r(2);
		const cs = new Set<number>();
		while (cs.size < n) cs.add(1 + r(7));
		apply([...cs].sort((a, b) => a - b).join(' '), String(6 + r(7)));
	}
</script>

<DpTable {steps} code={TABLE_CODE} messages={tableMessages} {lang} hashKey="min-coins" {hashInput} onhashinput={restore} note={text.note}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.coins}</span>
			<input type="text" bind:value={rawC} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field narrow">
			<span>{text.x}</span>
			<input type="text" bind:value={rawX} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} inputmode="numeric" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLE.coins.join(' '), String(EXAMPLE.X))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
