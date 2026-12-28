<script lang="ts">
	/** Visualizer of the Online Algorithms page: belady_faults / lru_faults / fifo_faults of templates/advanced/paging.cpp, request by request. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { CODE, EXAMPLE, POLICIES, messages, pagingSteps, parsePaging, type Policy } from './paging';
	import { pagingLegend } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'k; requests — k from 1 to 4, then 1 to 12 page numbers from 1 to 9',
			err: 'Give k (1 to 4), a semicolon, then 1 to 12 page numbers between 1 and 9, for example 3; 1 2 3 4 1 2 5 1 2 3 4 5.',
			policy: 'Rule',
			names: { belady: 'Belady (offline optimum)', lru: 'LRU', fifo: 'FIFO' },
			note: 'Row t is the cache after request t; a loaded page takes the slot of the page it evicts. Red request = fault, green = hit; the evicted page is in the last column.',
		},
		vi: {
			hint: 'k; dãy yêu cầu — k từ 1 đến 4, rồi 1 đến 12 số hiệu trang từ 1 đến 9',
			err: 'Bạn cần nhập k (1 đến 4), dấu chấm phẩy, rồi 1 đến 12 số hiệu trang trong khoảng 1 đến 9, ví dụ 3; 1 2 3 4 1 2 5 1 2 3 4 5.',
			policy: 'Quy tắc',
			names: { belady: 'Belady (tối ưu offline)', lru: 'LRU', fifo: 'FIFO' },
			note: 'Hàng t là bộ nhớ đệm sau yêu cầu t; trang được nạp vào chiếm ô của trang bị loại. Yêu cầu màu đỏ = lỗi trang, màu xanh lá = trúng; trang bị loại nằm ở cột cuối.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${EXAMPLE.k}; ${EXAMPLE.req.join(' ')}`;

	let raw = $state(EX);
	let input = $state(EX);
	let policy = $state<Policy>('belady');
	let error = $state(false);

	const steps = $derived.by(() => {
		const p = parsePaging(input) ?? EXAMPLE;
		return collect(pagingSteps(p.req, p.k, policy, lang));
	});

	function apply(s = raw) {
		error = parsePaging(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const k = 2 + r(2);
		const m = k + 1 + r(2);
		const req = Array.from({ length: 10 + r(3) }, () => 1 + r(m));
		apply(`${k}; ${req.join(' ')}`);
	}
</script>

<DpTable {steps} code={CODE[policy]} {messages} {lang} hashKey={`paging-${policy}`} hashInput={input} onhashinput={(s) => apply(s)} note={text.note} legend={pagingLegend(lang)}>
	{#snippet controls()}
		<label class="cpv-field narrow">
			<span>{text.policy}</span>
			<select bind:value={policy}>
				{#each POLICIES as p (p)}<option value={p}>{text.names[p]}</option>{/each}
			</select>
		</label>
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
