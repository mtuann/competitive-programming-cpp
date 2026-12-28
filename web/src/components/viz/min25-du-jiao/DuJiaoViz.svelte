<script lang="ts">
	/** Du's sieve visualizer (dp-table engine) running DuSieve::get of templates/math/du-jiao-prefix-phi-mu.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { DU_CODE, EXAMPLE, N_MAX, duSteps, messages, parseInput, sieveLimit } from './du-jiao';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: `n [K] [phi|mu], n ≤ ${N_MAX}`,
			err: `Enter n from 1 to ${N_MAX}, optionally the sieve limit K (1 ≤ K ≤ n) and phi or mu, for example "30 9 phi".`,
			note: 'One column per x in Q_n = {⌊n/i⌋}. Plain cells come from the sieve (x ≤ K); amber is the value being computed (it shows the running value), purple ones wait on the call stack, green ones are finished by the recursion. The arrow comes from the value read for the current block, labeled with the block length.',
			legend: { active: 'being computed (running value)', visited: 'read for this block', candidate: 'waiting on the call stack', done: 'computed by the recursion' },
		},
		vi: {
			input: `n [K] [phi|mu], n ≤ ${N_MAX}`,
			err: `Nhập n từ 1 đến ${N_MAX}, tùy chọn thêm giới hạn sàng K (1 ≤ K ≤ n) và phi hoặc mu, ví dụ "30 9 phi".`,
			note: 'Mỗi cột là một x thuộc Q_n = {⌊n/i⌋}. Ô không tô màu lấy từ sàng (x ≤ K); ô vàng là giá trị đang tính (hiện giá trị tạm), ô tím đang chờ trên ngăn xếp lời gọi, ô xanh lá đã được đệ quy tính xong. Mũi tên đi từ giá trị được đọc cho khối hiện tại, ghi độ dài khối.',
			legend: { active: 'đang tính (giá trị tạm)', visited: 'được đọc cho khối này', candidate: 'đang chờ trên ngăn xếp', done: 'đã tính bằng đệ quy' },
		},
	};
	const text = $derived(T[lang]);
	const example = `${EXAMPLE.n} ${EXAMPLE.K} ${EXAMPLE.fn}`;
	let raw = $state(example);
	let input = $state(EXAMPLE);
	let error = $state(false);
	const steps = $derived(collect(duSteps(input.n, input.K, input.fn), 400));

	function apply(s = raw) {
		const got = parseInput(s);
		error = got === null;
		if (got !== null) {
			input = got;
			raw = `${got.n} ${got.K} ${got.fn}`;
		}
	}
	function randomize() {
		const n = 10 + Math.floor(Math.random() * (N_MAX - 9));
		const K = Math.random() < 0.5 ? sieveLimit(n) : 1 + Math.floor(Math.random() * Math.floor(Math.sqrt(n)));
		apply(`${n} ${K} ${Math.random() < 0.5 ? 'phi' : 'mu'}`);
	}
</script>

<DpTable
	{steps}
	code={DU_CODE}
	{messages}
	{lang}
	hashKey="dujiao"
	hashInput={`${input.n} ${input.K} ${input.fn}`}
	onhashinput={(s) => parseInput(s) !== null && apply(s)}
	note={text.note}
	legend={[
		{ mark: 'active', label: text.legend.active },
		{ mark: 'visited', label: text.legend.visited },
		{ mark: 'candidate', label: text.legend.candidate },
		{ mark: 'done', label: text.legend.done },
	]}
	cellWidth={48}
>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.input})</span>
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
