<script lang="ts">
	/** Visualizer of the Optimization And Duality page: solve_game() of templates/advanced/zero-sum-game.cpp and its certificate. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { EXAMPLE, GAME_CODE, formatGame, gameMessages, gameSteps, parseGame } from './game';
	import { gameLegend } from './legend';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'rows separated by semicolons, entries by spaces; 1 to 4 rows and columns',
			err: 'Write 1 to 4 rows of 1 to 4 integers each (all rows the same length, |entry| ≤ 99), separated by semicolons. Example: 2 -1 3; -1 1 -2.',
			note: 'Entry (i, j) is what the column player pays when the row player picks row i and the column player picks column j. Headers show the optimal probabilities; the bottom row is pᵀa (payoff of each column against p), the right column is a q (payoff of each row against q).',
		},
		vi: {
			hint: 'các hàng ngăn cách bằng dấu chấm phẩy, các số bằng dấu cách; 1 đến 4 hàng và cột',
			err: 'Bạn cần ghi 1 đến 4 hàng, mỗi hàng 1 đến 4 số nguyên (các hàng dài bằng nhau, |số| ≤ 99), ngăn cách bằng dấu chấm phẩy. Ví dụ: 2 -1 3; -1 1 -2.',
			note: 'Ô (i, j) là số người chơi cột trả khi người chơi hàng chọn hàng i và người chơi cột chọn cột j. Tiêu đề ghi xác suất tối ưu; hàng dưới cùng là pᵀa (kỳ vọng của mỗi cột trước p), cột bên phải là a q (kỳ vọng của mỗi hàng trước q).',
		},
	};
	const text = $derived(T[lang]);
	const EX = formatGame(EXAMPLE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	const steps = $derived(collect(gameSteps(parseGame(input) ?? EXAMPLE)));

	function apply(s = raw) {
		error = parseGame(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const m = 2 + r(2);
		const n = 2 + r(3);
		apply(Array.from({ length: m }, () => Array.from({ length: n }, () => r(9) - 4).join(' ')).join('; '));
	}
</script>

<DpTable {steps} code={GAME_CODE} messages={gameMessages} {lang} hashKey="game" hashInput={input} onhashinput={(s) => apply(s)} note={text.note} legend={gameLegend[lang]}>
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
