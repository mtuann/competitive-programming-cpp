<script lang="ts">
	/** Visualizer of the Multiplicative Weights page: struct Hedge of templates/advanced/hedge.cpp, round by round. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { CODE, EXAMPLE, EXAMPLE_TEXT, hedgeSteps, messages, parseHedge } from './hedge';
	import { hedgeLegend } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'eta; rounds — eta in (0, 5] or ln2, then 1 to 10 rounds, each a string of 0/1 losses, one digit per expert (1 to 6 experts)',
			err: 'Give eta (a number in (0, 5] or ln2), a semicolon, then 1 to 10 rounds of equal length (1 to 6 digits 0 or 1), for example ln2; 1001 0101 0110.',
			note: 'Row t: the losses of round t, the distribution p_t that Hedge plays before seeing them, the expected loss <p_t, l_t>, the running total ALG and the best expert so far.',
		},
		vi: {
			hint: 'eta; các vòng — eta trong (0, 5] hoặc ln2, rồi 1 đến 10 vòng, mỗi vòng là một xâu mất mát 0/1, mỗi chuyên gia một chữ số (1 đến 6 chuyên gia)',
			err: 'Bạn cần nhập eta (một số trong (0, 5] hoặc ln2), dấu chấm phẩy, rồi 1 đến 10 vòng cùng độ dài (1 đến 6 chữ số 0 hoặc 1), ví dụ ln2; 1001 0101 0110.',
			note: 'Hàng t: mất mát của vòng t, phân phối p_t mà Hedge chơi trước khi thấy chúng, mất mát kỳ vọng <p_t, l_t>, tổng ALG tới lúc đó và chuyên gia tốt nhất tới lúc đó.',
		},
	};
	const text = $derived(T[lang]);

	let raw = $state(EXAMPLE_TEXT);
	let input = $state(EXAMPLE_TEXT);
	let error = $state(false);

	const steps = $derived.by(() => {
		const p = parseHedge(input) ?? EXAMPLE;
		return collect(hedgeSteps(p.rounds, p.eta, lang));
	});

	function apply(s = raw) {
		error = parseHedge(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 3 + r(2);
		const rounds = Array.from({ length: 6 + r(3) }, () => Array.from({ length: n }, () => r(2)).join(''));
		apply(`ln2; ${rounds.join(' ')}`);
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="hedge" hashInput={input} onhashinput={(s) => apply(s)} note={text.note} legend={hedgeLegend(lang)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLE_TEXT)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
