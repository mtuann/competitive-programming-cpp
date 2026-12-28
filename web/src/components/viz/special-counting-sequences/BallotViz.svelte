<script lang="ts">
	/** Visualizer of the Special Counting Sequences page: ballot_table of catalan-ballot.cpp on a small n and depth cap. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { BALLOT_CODE, EXAMPLE, ballotSteps, messages, type BallotInput } from './seq';
	import { legendOf } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: '"n max_h" with 1 ≤ n ≤ 8 and 0 ≤ max_h ≤ 4',
			err: 'Give two whole numbers "n max_h": 1 ≤ n ≤ 8 and 0 ≤ max_h ≤ 4.',
			note: 'Column i is the prefix length, row h the balance (largest on top). A cell adds the cell below-left (the prefix ends with "(") and the cell above-left (it ends with ")"). Set max_h below n/2 to count sequences of bounded depth.',
		},
		vi: {
			hint: '"n max_h" với 1 ≤ n ≤ 8 và 0 ≤ max_h ≤ 4',
			err: 'Bạn cần nhập hai số nguyên "n max_h": 1 ≤ n ≤ 8 và 0 ≤ max_h ≤ 4.',
			note: 'Cột i là độ dài tiền tố, hàng h là độ cân bằng (lớn nhất ở trên). Một ô cộng ô dưới-trái (tiền tố kết thúc bằng "(") và ô trên-trái (kết thúc bằng ")"). Đặt max_h nhỏ hơn n/2 để đếm các dãy có độ sâu bị giới hạn.',
		},
	};
	const text = $derived(T[lang]);
	const show = (c: BallotInput) => `${c.n} ${c.maxH}`;
	const EX = show(EXAMPLE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): BallotInput | null {
		const v = s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
		if (v.length !== 2 || v.some((x) => !Number.isInteger(x))) return null;
		const [n, maxH] = v;
		if (n < 1 || n > 8 || maxH < 0 || maxH > 4) return null;
		return { n, maxH };
	}
	const steps = $derived(collect(ballotSteps(parse(input) ?? EXAMPLE)));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 2 * (1 + r(4));
		apply(`${n} ${1 + r(Math.min(4, n / 2))}`);
	}
</script>

<DpTable {steps} legend={legendOf(steps, lang)} code={BALLOT_CODE} {messages} {lang} hashKey="ballot" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
