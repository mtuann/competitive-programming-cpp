<script lang="ts">
	/** Interactive matrix-tree theorem (templates/math/matrix-tree.cpp): Laplacian, delete vertex 1, determinant. Use with client:visible. */
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import Matrix from '../kit/Matrix.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Mark } from '../kit/marks';
	import { circleLayout } from '../kit/layout';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/math/matrix-tree.cpp?raw';
	import {
		COMPOSITES,
		EXAMPLE_EDGES,
		EXAMPLE_MOD,
		EXAMPLE_N,
		MAX_N,
		PRIMES,
		cellMarks,
		edgeCellMarks,
		extractCode,
		formatEdges,
		isPrime,
		kirchhoff,
		messages,
		parseEdges,
		randomGraph,
		rowMarks,
		type Edge,
		type KState,
	} from './kirchhoff';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					n: 'Số đỉnh n',
					edges: 'cạnh u-v cách nhau bởi dấu cách, tối đa 12',
					mod: 'Modulo',
					prime: 'nguyên tố: det_mod_prime',
					composite: 'hợp số: det_mod_any (Euclid)',
					laplacian: 'Ma trận Laplace L (mod {m})',
					reduced: 'L bỏ hàng và cột của đỉnh 1',
					det: 'det hiện tại',
					legend: { active: 'đang thay đổi', visited: 'hàng trụ', done: 'phần tử trụ đã nhân vào det', bad: 'cột toàn số 0' },
				}
			: {
					n: 'Vertices n',
					edges: 'edges u-v separated by spaces, up to 12',
					mod: 'Modulus',
					prime: 'prime: det_mod_prime',
					composite: 'composite: det_mod_any (Euclid)',
					laplacian: 'Laplacian L (mod {m})',
					reduced: 'L without the row and column of vertex 1',
					det: 'det so far',
					legend: { active: 'changing now', visited: 'pivot row', done: 'pivot multiplied into det', bad: 'all-zero column' },
				},
	);

	let n = $state(EXAMPLE_N);
	let edges = $state<Edge[]>(EXAMPLE_EDGES.map((e) => [...e] as Edge));
	let mod = $state(EXAMPLE_MOD);
	let edgesText = $state(formatEdges(EXAMPLE_EDGES));
	const ERROR: Record<Lang, string> = {
		en: 'Write each edge as u-v with both ends from 1 to n, for example 1-2 2-3; up to 12 edges.',
		vi: 'Viết mỗi cạnh dạng u-v, hai đầu từ 1 đến n, ví dụ 1-2 2-3; tối đa 12 cạnh.',
	};
	let inputError = $state(false);

	const code = $derived(extractCode(template, isPrime(mod)));
	/** Edges that still fit after n was lowered. */
	const valid = $derived(edges.filter(([u, v]) => u <= n && v <= n));
	const steps = $derived(collect(kirchhoff(n, valid, mod, code)));
	const pos = $derived(circleLayout(n));

	function apply() {
		const parsed = parseEdges(edgesText, n);
		if (!parsed) {
			inputError = true;
			return;
		}
		inputError = false;
		edges = parsed;
	}
	function randomize() {
		const g = randomGraph();
		n = g.n;
		edges = g.edges;
		edgesText = formatEdges(g.edges);
		inputError = false;
	}
	function example() {
		n = EXAMPLE_N;
		edges = EXAMPLE_EDGES.map((e) => [...e] as Edge);
		mod = EXAMPLE_MOD;
		edgesText = formatEdges(edges);
		inputError = false;
	}

	function graphOf(s: KState) {
		const marks: Record<number, Mark> = {};
		if (s.kind === 'edge' && s.edge >= 0) {
			for (let i = 0; i < s.edge; i++) marks[i] = 'visited';
			marks[s.edge] = valid[s.edge][0] === valid[s.edge][1] ? 'bad' : 'active';
		} else if (s.kind !== 'start') for (let i = 0; i < valid.length; i++) marks[i] = 'visited';
		return {
			nodes: Array.from({ length: n }, (_, i) => ({ id: i + 1, label: i + 1, ...pos[i], mark: (s.reduced && i === 0 ? 'muted' : undefined) as Mark | undefined })),
			edges: valid.map(([u, v], i) => ({ from: u, to: v, mark: marks[i] })).filter((e) => e.from !== e.to),
		};
	}
</script>

<Player {steps} {code} messages={messages[lang]} {labels}>
	{#snippet controls()}
		<label class="cpv-field narrow">
			<span>{text.n}</span>
			<select bind:value={n}>
				{#each Array.from({ length: MAX_N }, (_, i) => i + 1) as k (k)}<option value={k}>{k}</option>{/each}
			</select>
		</label>
		<label class="cpv-field narrow">
			<span>{text.mod}</span>
			<select bind:value={mod}>
				<optgroup label={text.prime}>
					{#each PRIMES as p (p)}<option value={p}>{p}</option>{/each}
				</optgroup>
				<optgroup label={text.composite}>
					{#each COMPOSITES as p (p)}<option value={p}>{p}</option>{/each}
				</optgroup>
			</select>
		</label>
		<label class="cpv-field grow">
			<span>{labels.input} ({text.edges})</span>
			<input type="text" bind:value={edgesText} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{ERROR[lang]}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: KState)}
		{@const g = graphOf(s)}
		<div class="cpv-stack">
			<div class="cpv-row">
				<div class="graph">
					<GraphView nodes={g.nodes} edges={g.edges} width={240} height={200} radius={16} autoBend label={lang === 'vi' ? 'Đồ thị' : 'Graph'} />
				</div>
				<div class="matrix">
					<Matrix
						title={s.reduced ? text.reduced : text.laplacian.replace('{m}', String(mod))}
						rows={s.a.length ? s.a : [['']]}
						rowHeaders={s.reduced ? s.a.map((_, i) => `R${i + 1}`) : s.labels.map(String)}
						colHeaders={s.labels.map(String)}
						marks={{ ...cellMarks(s), ...edgeCellMarks(s, valid) }}
						rowMarks={rowMarks(s)}
						cellWidth={mod >= 100 ? 50 : 40}
						minScale={0.8}
					/>
				</div>
				{#if s.reduced}
					<div class="det"><span class="label">{text.det}</span><strong>{s.det}</strong></div>
				{/if}
			</div>
			<Legend
				{lang}
				items={[
					{ mark: 'active', label: text.legend.active },
					{ mark: 'visited', label: text.legend.visited },
					{ mark: 'done', label: text.legend.done },
					{ mark: 'bad', label: text.legend.bad },
				]}
			/>
		</div>
	{/snippet}
</Player>

<style>
	.graph {
		flex: 0 1 15rem;
		min-width: 0;
	}
	.matrix {
		flex: 0 1 auto;
		min-width: 0;
		max-width: 100%;
	}
	.det {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		align-self: center;
	}
	.label {
		font-size: 11px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--sl-color-gray-2);
	}
	.det strong {
		font-size: var(--sl-text-2xl);
	}
</style>
