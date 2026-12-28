<script lang="ts">
	/** best(x) of templates/dp/min-coins.cpp on the recursion-tree engine, with the memo switched on or off. */
	import FieldError from '../kit/FieldError.svelte';
	import RecursionTree from '../engines/recursion-tree/RecursionTree.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { coinTree, EXAMPLE, MEMO_CODE, NAIVE_CODE, naiveTreeSize, parseCoins, treeLegend, treeMessages } from './min-coins';

	let { lang = 'en', memo: memoStart = false }: { lang?: Lang; memo?: boolean } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const MAX_NODES = 40;
	const T = {
		en: { coins: 'Coin values (1–4 integers in 1..9)', x: 'Total x (0..9)', memo: 'Memo', off: 'off: naive recursion', on: 'on: memoized', err: 'Enter 1–4 coin values from 1 to 9 and a total x from 0 to 9.', big: `The naive tree would have more than ${MAX_NODES} calls: choose a smaller x or larger coins.` },
		vi: { coins: 'Mệnh giá (1–4 số nguyên trong 1..9)', x: 'Tổng x (0..9)', memo: 'Memo', off: 'tắt: đệ quy thường', on: 'bật: có ghi nhớ', err: 'Nhập 1–4 mệnh giá từ 1 đến 9 và tổng x từ 0 đến 9.', big: `Cây đệ quy thường sẽ có hơn ${MAX_NODES} lời gọi: hãy chọn x nhỏ hơn hoặc mệnh giá lớn hơn.` },
	};
	const text = $derived(T[lang]);
	let rawC = $state(EXAMPLE.coins.join(' '));
	let rawX = $state(String(EXAMPLE.X));
	let input = $state({ ...EXAMPLE });
	// svelte-ignore state_referenced_locally (the prop only sets the starting value)
	let memo = $state(memoStart);
	let error = $state('');
	const steps = $derived(collect(coinTree(input.coins, input.X, memo)));
	const hashInput = $derived(`${input.coins.join(',')}|${input.X}|${memo ? 1 : 0}`);

	function apply(c = rawC, x = rawX) {
		const got = parseCoins(c, x, 9);
		if (!got) {
			error = text.err;
			return;
		}
		if (naiveTreeSize(got.coins, got.X) > MAX_NODES) {
			error = text.big;
			return;
		}
		error = '';
		input = got;
		rawC = got.coins.join(' ');
		rawX = String(got.X);
	}
	function restore(s: string) {
		const [c = '', x = '', m = '0'] = s.split('|');
		memo = m === '1';
		apply(c.replace(/,/g, ' '), x);
	}
</script>

<RecursionTree {steps} code={memo ? MEMO_CODE : NAIVE_CODE} messages={treeMessages} {lang} legend={treeLegend(lang, memo)} hashKey={memo ? 'coin-memo' : 'coin-naive'} {hashInput} onhashinput={restore}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.coins}</span>
			<input type="text" bind:value={rawC} aria-invalid={!!error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field narrow">
			<span>{text.x}</span>
			<input type="text" bind:value={rawX} aria-invalid={!!error} aria-describedby={error ? `${uid}-error` : undefined} inputmode="numeric" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field">
			<span>{text.memo}</span>
			<select value={memo ? '1' : '0'} onchange={(e) => (memo = e.currentTarget.value === '1')}>
				<option value="0">{text.off}</option>
				<option value="1">{text.on}</option>
			</select>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={() => apply(EXAMPLE.coins.join(' '), String(EXAMPLE.X))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{error}</FieldError>{/if}
	{/snippet}
</RecursionTree>
