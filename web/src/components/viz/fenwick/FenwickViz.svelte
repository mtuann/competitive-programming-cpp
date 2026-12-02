<script lang="ts">
	import { onMount } from 'svelte';
	import Player from '../kit/Player.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/data-structures/fenwick-point-prefix.cpp?raw';
	import { EXAMPLE_VALUES, extractStruct, lowbit, messages, pointAdd, prefixQuery, type FenwickState } from './fenwick';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? { op: 'Thao tác', query: 'Truy vấn tiền tố sum(1..r)', update: 'Cập nhật điểm a[i] += delta', array: 'Mảng a', blocks: 'Các khối Fenwick (bit[i] phủ đoạn (i − lowbit(i), i])', valuesHint: 'các số cách nhau bởi dấu phẩy, tối đa 16 số' }
			: { op: 'Operation', query: 'Prefix query sum(1..r)', update: 'Point update a[i] += delta', array: 'Array a', blocks: 'Fenwick blocks (bit[i] covers (i − lowbit(i), i])', valuesHint: 'comma-separated, up to 16 numbers' },
	);
	const code = extractStruct(template);
	const HASH_KEY = '#fenwick=';

	let values = $state([...EXAMPLE_VALUES]);
	let valuesText = $state(EXAMPLE_VALUES.join(', '));
	let inputError = $state(false);
	let op = $state<'query' | 'update'>('query');
	let r = $state(6);
	let i = $state(5);
	let delta = $state(3);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const n = $derived(values.length);
	const steps = $derived(
		collect(op === 'query' ? prefixQuery(values, Math.min(r, n), code) : pointAdd(values, Math.min(i, n), delta, code)),
	);

	function applyValues() {
		const parsed = valuesText
			.split(/[\s,;]+/)
			.filter(Boolean)
			.map(Number);
		if (parsed.length === 0 || parsed.length > 16 || parsed.some((x) => !Number.isInteger(x) || Math.abs(x) > 999)) {
			inputError = true;
			return;
		}
		inputError = false;
		values = parsed;
		r = Math.min(r, parsed.length);
		i = Math.min(i, parsed.length);
	}
	function randomize() {
		const size = 8 + Math.floor(Math.random() * 9);
		values = Array.from({ length: size }, () => 1 + Math.floor(Math.random() * 9));
		valuesText = values.join(', ');
		r = 1 + Math.floor(Math.random() * size);
		i = 1 + Math.floor(Math.random() * size);
		inputError = false;
	}
	function example() {
		values = [...EXAMPLE_VALUES];
		valuesText = values.join(', ');
		op = 'query';
		r = 6;
		i = 5;
		delta = 3;
		inputError = false;
	}

	function encode(index: number) {
		return `${HASH_KEY}${op === 'query' ? `q.${r}` : `u.${i}.${delta}`}~${values.join('.')}~${index}`;
	}
	async function share() {
		const url = `${location.origin}${location.pathname}${encode(currentIndex)}`;
		history.replaceState(null, '', url);
		try {
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			/* clipboard may be unavailable; the URL bar still has the link */
		}
	}

	onMount(() => {
		if (!location.hash.startsWith(HASH_KEY)) return;
		const [opPart, valuePart, stepPart] = decodeURIComponent(location.hash.slice(HASH_KEY.length)).split('~');
		const parsed = (valuePart ?? '').split('.').map(Number);
		if (parsed.length && parsed.length <= 16 && parsed.every(Number.isInteger)) {
			values = parsed;
			valuesText = parsed.join(', ');
		}
		const [kind, x, d] = (opPart ?? '').split('.');
		if (kind === 'u') {
			op = 'update';
			i = Number(x) || 1;
			delta = Number(d) || 1;
		} else if (kind === 'q') {
			op = 'query';
			r = Number(x) || 1;
		}
		startIndex = Number(stepPart) || 0;
	});

	// Drawing geometry
	const CELL = 46;
	const GAP = 4;
	const ROW = 34;
	const BLOCK = 40;
	const levels = $derived(Math.floor(Math.log2(Math.max(n, 1))) + 1);
	const width = $derived(n * (CELL + GAP) + GAP);
	const arrayTop = 22;
	const blocksTop = $derived(arrayTop + ROW + 44);
	const height = $derived(blocksTop + levels * (BLOCK + 6) + 4);
	const x = (pos: number) => GAP + (pos - 1) * (CELL + GAP);

	function blockClass(s: FenwickState, k: number) {
		if (s.idx === k) return 'active';
		if (s.path.includes(k)) return 'visited';
		return '';
	}
	function cellClass(s: FenwickState, pos: number) {
		if (s.changed === pos) return 'changed';
		if (s.covered && pos >= s.covered[0] && pos <= s.covered[1]) return 'covered';
		return '';
	}
</script>

<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="field">
			<span>{text.op}</span>
			<select bind:value={op}>
				<option value="query">{text.query}</option>
				<option value="update">{text.update}</option>
			</select>
		</label>
		{#if op === 'query'}
			<label class="field narrow">
				<span>r</span>
				<select bind:value={r}>
					{#each Array.from({ length: n }, (_, k) => k + 1) as k}<option value={k}>{k}</option>{/each}
				</select>
			</label>
		{:else}
			<label class="field narrow">
				<span>i</span>
				<select bind:value={i}>
					{#each Array.from({ length: n }, (_, k) => k + 1) as k}<option value={k}>{k}</option>{/each}
				</select>
			</label>
			<label class="field narrow">
				<span>delta</span>
				<input type="number" bind:value={delta} min="-99" max="99" />
			</label>
		{/if}
		<label class="field grow">
			<span>{labels.input} ({text.valuesHint})</span>
			<input
				type="text"
				bind:value={valuesText}
				aria-invalid={inputError}
				onkeydown={(e) => e.key === 'Enter' && applyValues()}
			/>
		</label>
		<div class="buttons">
			<button type="button" onclick={applyValues}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<p class="error">{labels.invalidInput}</p>{/if}
	{/snippet}

	{#snippet visual(s: FenwickState)}
		<svg viewBox={`0 0 ${width} ${height}`} style={`max-width: ${width}px`} role="img" aria-label={text.blocks}>
			<text class="label" x={GAP} y={14}>{text.array}</text>
			{#each Array.from({ length: n }, (_, k) => k + 1) as pos}
				<g class={`cell ${cellClass(s, pos)}`}>
					<rect x={x(pos)} y={arrayTop} width={CELL} height={ROW} rx="6" />
					<text class="value" x={x(pos) + CELL / 2} y={arrayTop + ROW / 2 + 5} text-anchor="middle">{s.a[pos]}</text>
					<text class="index" x={x(pos) + CELL / 2} y={arrayTop + ROW + 14} text-anchor="middle">{pos}</text>
				</g>
			{/each}

			<text class="label" x={GAP} y={blocksTop - 8}>{text.blocks}</text>
			{#each Array.from({ length: n }, (_, k) => k + 1) as k}
				{@const lb = lowbit(k)}
				{@const level = Math.log2(lb)}
				{@const bx = x(k - lb + 1)}
				{@const bw = lb * (CELL + GAP) - GAP}
				{@const by = blocksTop + level * (BLOCK + 6)}
				<g class={`block ${blockClass(s, k)}`}>
					<title>bit[{k}] = sum a[{k - lb + 1}..{k}] = {s.bit[k]}</title>
					<rect x={bx} y={by} width={bw} height={BLOCK} rx="6" />
					{#if lb === 1}
						<text class="tag" x={bx + bw / 2} y={by + 12} text-anchor="middle">bit[{k}]</text>
						<text class="value" x={bx + bw / 2} y={by + BLOCK - 8} text-anchor="middle">{s.bit[k]}</text>
					{:else}
						<text class="tag" x={bx + 7} y={by + BLOCK / 2 + 4}>bit[{k}]</text>
						<text class="value" x={bx + bw - 8} y={by + BLOCK / 2 + 5} text-anchor="end">{s.bit[k]}</text>
					{/if}
				</g>
			{/each}
		</svg>
	{/snippet}
</Player>

<style>
	.field {
		display: grid;
		gap: 0.2rem;
		margin: 0;
	}
	.field span {
		color: var(--sl-color-gray-2);
		font-size: var(--sl-text-xs);
	}
	.field select,
	.field input {
		height: 2.1rem;
		border-radius: 0.4rem;
		border: 1px solid var(--cp-viz-border);
		background: var(--sl-color-bg);
		color: var(--sl-color-text);
		padding-inline: 0.5rem;
		font: inherit;
		margin: 0;
	}
	.field.narrow input,
	.field.narrow select {
		width: 5rem;
	}
	.field.grow {
		flex: 1 1 14rem;
	}
	.field input[aria-invalid='true'] {
		border-color: #e5484d;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin: 0;
	}
	.buttons button {
		height: 2.1rem;
		border-radius: 0.4rem;
		border: 1px solid var(--cp-viz-border);
		background: var(--sl-color-bg);
		color: var(--sl-color-text);
		padding-inline: 0.7rem;
		cursor: pointer;
		margin: 0;
	}
	.error {
		color: #e5484d;
		margin: 0;
		width: 100%;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		font-family: var(--sl-font-mono);
	}
	.label {
		fill: var(--sl-color-gray-3);
		font-size: 11px;
		font-family: var(--sl-font);
	}
	rect {
		fill: var(--cp-viz-cell);
		stroke: var(--cp-viz-border);
		transition: fill 0.25s ease, stroke 0.25s ease;
	}
	.value {
		fill: var(--cp-viz-cell-text);
		font-size: 14px;
		font-weight: 600;
	}
	.index,
	.tag {
		fill: var(--sl-color-gray-3);
		font-size: 10px;
	}
	.cell.covered rect {
		fill: var(--cp-viz-range);
		stroke: var(--sl-color-accent);
	}
	.cell.changed rect,
	.block.active rect {
		fill: var(--cp-viz-active);
		stroke: var(--cp-viz-active);
	}
	.cell.changed .value,
	.block.active .value,
	.block.active .tag {
		fill: var(--cp-viz-active-text);
	}
	.block.visited rect {
		fill: var(--cp-viz-visited);
		stroke: var(--cp-viz-visited);
	}
	.block.visited .value,
	.block.visited .tag {
		fill: var(--cp-viz-visited-text);
	}
</style>
