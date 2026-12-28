<script lang="ts">
	/** Edit distance visualizer (dp-table engine) running edit_table + edit_script of templates/dp/edit-distance.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, editSteps, legend, messages, parseInput } from './alignment';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: 'Strings a and b (1–7 capital letters each)',
			err: 'Enter two words of 1 to 7 capital letters, e.g. LOVE MOVIE.',
			note: 'Row i is the prefix of a of length i (its last letter is shown), column j the prefix of b of length j; ∅ is the empty prefix. Each cell reads the diagonal (keep / replace), the cell above (delete) and the cell to the left (insert).',
		},
		vi: {
			input: 'Hai xâu a và b (mỗi xâu 1–7 chữ in hoa)',
			err: 'Nhập hai từ gồm 1 đến 7 chữ in hoa, ví dụ LOVE MOVIE.',
			note: 'Hàng i là tiền tố độ dài i của a (hiện chữ cuối của nó), cột j là tiền tố độ dài j của b; ∅ là tiền tố rỗng. Mỗi ô đọc ô chéo (giữ / thay), ô phía trên (xóa) và ô bên trái (chèn).',
		},
	};
	const text = $derived(T[lang]);
	const example = `${EXAMPLE.a} ${EXAMPLE.b}`;
	let raw = $state(example);
	let input = $state({ ...EXAMPLE });
	let error = $state(false);
	const steps = $derived(collect(editSteps(input.a, input.b, lang)));
	const hashInput = $derived(`${input.a}-${input.b}`);

	function apply(s = raw) {
		const got = parseInput(s);
		error = got === null;
		if (got) {
			input = got;
			raw = `${got.a} ${got.b}`;
		}
	}
	function restore(s: string) {
		const t = s.replace(/-/g, ' ');
		if (parseInput(t)) apply(t);
	}
	function randomize() {
		const word = () => Array.from({ length: 3 + Math.floor(Math.random() * 4) }, () => 'ABCD'[Math.floor(Math.random() * 4)]).join('');
		apply(`${word()} ${word()}`);
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="edit-distance" {hashInput} onhashinput={restore} note={text.note} legend={legend(lang)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.input}</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(example)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
