<script lang="ts">
	/** Visualizer of the GCD / LCM page: extended Euclid on (a, b) as a table, one row per recursive call. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { EXAMPLE, EXT_CODE, extGcd, messages } from './ext-gcd';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'two integers a b, each from −9999 to 9999',
			err: 'Give exactly two whole numbers a and b with |a|, |b| ≤ 9999.',
			note: 'Rows: the recursive calls, top = first call. Going down fills a, b and a / b; coming back up fills x and y of each row from the row below it.',
		},
		vi: {
			hint: 'hai số nguyên a b, mỗi số từ −9999 đến 9999',
			err: 'Bạn cần nhập đúng hai số nguyên a và b với |a|, |b| ≤ 9999.',
			note: 'Hàng: các lời gọi đệ quy, hàng trên cùng là lời gọi đầu tiên. Đi xuống điền a, b và a / b; quay lên điền x và y của mỗi hàng từ hàng ngay dưới nó.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${EXAMPLE.a} ${EXAMPLE.b}`;

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): [number, number] | null {
		const parts = s.trim().replace(/[−–]/g, '-').split(/[\s,]+/).filter(Boolean).map(Number);
		if (parts.length !== 2 || parts.some((v) => !Number.isInteger(v) || Math.abs(v) > 9999)) return null;
		return [parts[0], parts[1]];
	}
	const steps = $derived.by(() => {
		const [a, b] = parse(input) ?? [EXAMPLE.a, EXAMPLE.b];
		return collect(extGcd(a, b));
	});

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		apply(`${20 + r(180)} ${10 + r(150)}`);
	}
</script>

<DpTable {steps} code={EXT_CODE} {messages} {lang} hashKey="ext-gcd" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
