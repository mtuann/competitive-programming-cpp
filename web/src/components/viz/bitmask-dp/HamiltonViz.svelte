<script lang="ts">
	/** dp[mask][last] (dp-table engine) running hamiltonian_paths of templates/dp/bitmask-subset-iterate.cpp from city 1. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, hamiltonSteps, legend, messages, parseFlights, showFlights, type Flights } from './bitmask';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			n: 'Cities n (2..4)',
			edges: 'Flights a-b (1..16, repeats allowed)',
			err: 'Enter n from 2 to 4 and 1 to 16 flights a-b with 1 ≤ a, b ≤ n.',
			note: 'Rows: masks that contain city 1 (bit 0), written city n … city 1 from left to right. Columns: v, the city the route ends at is v + 1. "·" = v is not in the mask.',
		},
		vi: {
			n: 'Số thành phố n (2..4)',
			edges: 'Các chuyến bay a-b (1..16, được lặp)',
			err: 'Nhập n từ 2 đến 4 và 1 đến 16 chuyến bay a-b với 1 ≤ a, b ≤ n.',
			note: 'Hàng: các mask chứa thành phố 1 (bit 0), viết thành phố n … thành phố 1 từ trái sang phải. Cột: v, hành trình kết thúc ở thành phố v + 1. "·" = v không thuộc mask.',
		},
	};
	const text = $derived(T[lang]);
	let rawN = $state(String(EXAMPLE.n));
	let rawE = $state(showFlights(EXAMPLE));
	let input = $state<Flights>({ ...EXAMPLE });
	let error = $state(false);
	const steps = $derived(collect(hamiltonSteps(input)));
	const hashInput = $derived(`${input.n}|${showFlights(input).replace(/ /g, ',')}`);

	function apply(n = rawN, e = rawE) {
		const got = parseFlights(n, e);
		error = got === null;
		if (got) {
			input = got;
			rawN = String(got.n);
			rawE = showFlights(got);
		}
	}
	function restore(s: string) {
		const [n = '', e = ''] = s.split('|');
		if (parseFlights(n, e.replace(/,/g, ' '))) apply(n, e.replace(/,/g, ' '));
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 3 + r(2);
		const m = n + 2 + r(n * 2);
		const edges: string[] = [];
		for (let i = 0; i < m; i++) {
			const a = 1 + r(n);
			let b = 1 + r(n);
			if (b === a) b = (b % n) + 1;
			edges.push(`${a}-${b}`);
		}
		apply(String(n), edges.join(' '));
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="bitmask-hamilton" {hashInput} onhashinput={restore} note={text.note} legend={legend(lang)}>
	{#snippet controls()}
		<label class="cpv-field narrow">
			<span>{text.n}</span>
			<input type="text" bind:value={rawN} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} inputmode="numeric" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field grow">
			<span>{text.edges}</span>
			<input type="text" bind:value={rawE} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(String(EXAMPLE.n), showFlights(EXAMPLE))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
