<script lang="ts">
	import { onMount } from 'svelte';
	import Player from '../kit/Player.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Mark } from '../kit/marks';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import bfsTemplate from '../../../../../templates/graphs/bfs.cpp?raw';
	import dfsTemplate from '../../../../../templates/graphs/dfs-iterative.cpp?raw';
	import {
		EXAMPLE_EDGES,
		EXAMPLE_POS,
		MAX_M,
		MAX_N,
		bfs,
		dfs,
		extractCore,
		formatEdges,
		layeredPositions,
		messages,
		nodeCount,
		parseEdges,
		type Mode,
		type TraversalState,
	} from './bfs-dfs';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					mode: 'Thuật toán',
					source: 'Đỉnh nguồn',
					edges: `Cạnh (vô hướng, tối đa ${MAX_N} đỉnh, ${MAX_M} cạnh)`,
					graph: 'Đồ thị',
					queue: 'Hàng đợi q (lấy ra ở bên trái)',
					stack: 'Ngăn xếp st (lấy ra ở bên phải)',
					empty: 'rỗng',
					dist: 'Mảng dist[v]',
					order: 'Mảng order (thứ tự thăm)',
					noneYet: 'chưa thăm đỉnh nào',
					finalBfs: 'đã có khoảng cách ngắn nhất; cạnh xanh lá = cây BFS',
					finalDfs: 'đã thăm; cạnh xanh lá = cây DFS',
					legendBfs: { active: 'đang xử lý u', candidate: 'trong hàng đợi', visited: 'đã xử lý xong', edge: 'cạnh cây BFS (parent)' },
					legendDfs: { active: 'đang xử lý u', candidate: 'trong ngăn xếp', visited: 'đã thăm', muted: 'bản sao cũ còn trong ngăn xếp', bad: 'lấy ra bản sao cũ → bỏ qua' },
				}
			: {
					mode: 'Algorithm',
					source: 'Source',
					edges: `Edges (undirected, up to ${MAX_N} nodes, ${MAX_M} edges)`,
					graph: 'Graph',
					queue: 'Queue q (pop from the left)',
					stack: 'Stack st (pop from the right)',
					empty: 'empty',
					dist: 'Array dist[v]',
					order: 'Array order (visit order)',
					noneYet: 'nothing visited yet',
					finalBfs: 'shortest distance known; green edges = BFS tree',
					finalDfs: 'visited; green edges = DFS tree',
					legendBfs: { active: 'processing u', candidate: 'in the queue', visited: 'finished', edge: 'BFS tree edge (parent)' },
					legendDfs: { active: 'processing u', candidate: 'on the stack', visited: 'visited', muted: 'stale copy still on the stack', bad: 'stale copy popped → skipped' },
				},
	);
	const bfsCode = extractCore(bfsTemplate, 'cout << dist');
	const dfsCode = extractCore(dfsTemplate, 'for (int x : order)');
	const HASH_KEY = '#bfs-dfs=';

	let mode = $state<Mode>('bfs');
	let edges = $state<[number, number][]>(EXAMPLE_EDGES.map((e) => [...e] as [number, number]));
	let edgesText = $state(formatEdges(EXAMPLE_EDGES));
	let source = $state(0);
	let isExample = $state(true);
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);
	/** Bumped after restoring a shared link: remounts the Player so it opens at `startIndex` for the restored input. */
	let restored = $state(0);

	const n = $derived(nodeCount(edges));
	const code = $derived(mode === 'bfs' ? bfsCode : dfsCode);
	const src = $derived(Math.min(source, n - 1));
	const steps = $derived(collect(mode === 'bfs' ? bfs(edges, src, bfsCode) : dfs(edges, src, dfsCode)));
	const pos = $derived(isExample ? EXAMPLE_POS : layeredPositions(n, edges));

	function apply() {
		const e = parseEdges(edgesText);
		if (!e) {
			inputError = true;
			return;
		}
		inputError = false;
		edges = e;
		isExample = formatEdges(e) === formatEdges(EXAMPLE_EDGES);
		source = Math.min(source, nodeCount(e) - 1);
	}
	function randomize() {
		const count = 6 + Math.floor(Math.random() * 4);
		const r = (m: number) => Math.floor(Math.random() * m);
		const set = new Map<string, [number, number]>();
		// a random spanning tree keeps the graph connected, then a few extra edges make cycles
		for (let i = 1; i < count; i += 1) {
			const p = Math.max(0, i - 1 - r(3));
			set.set(`${p}-${i}`, [p, i]);
		}
		for (let k = 0; k < 2 + r(3); k += 1) {
			const a = r(count);
			const b = r(count);
			if (a !== b) set.set(`${Math.min(a, b)}-${Math.max(a, b)}`, [Math.min(a, b), Math.max(a, b)]);
		}
		edges = [...set.values()].slice(0, MAX_M).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
		edgesText = formatEdges(edges);
		isExample = false;
		source = 0;
		inputError = false;
	}
	function example() {
		edges = EXAMPLE_EDGES.map((e) => [...e] as [number, number]);
		edgesText = formatEdges(edges);
		isExample = true;
		source = 0;
		inputError = false;
	}

	function encode(index: number) {
		return `${HASH_KEY}${mode}~${src}~${edges.map(([a, b]) => `${a}-${b}`).join('.')}~${index}`;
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
		const [modePart, srcPart, edgePart, stepPart] = location.hash.slice(HASH_KEY.length).split('~');
		const e = parseEdges((edgePart ?? '').replace(/\./g, ' '));
		const s = Number(srcPart);
		if (!e || (modePart !== 'bfs' && modePart !== 'dfs') || !Number.isInteger(s) || s < 0 || s >= nodeCount(e)) return;
		mode = modePart;
		edges = e;
		edgesText = formatEdges(e);
		isExample = formatEdges(e) === formatEdges(EXAMPLE_EDGES);
		source = s;
		startIndex = Math.max(0, Number(stepPart) || 0);
		restored += 1;
	});

	const isPair = (a: number, b: number, x: number, y: number) => (a === x && b === y) || (a === y && b === x);

	const isFinal = (s: TraversalState) => s.u === -1 && s.frontier.length === 0 && s.processed.length > 0;

	function nodeMark(s: TraversalState, x: number): Mark | undefined {
		if (isFinal(s)) return s.processed.includes(x) ? 'done' : 'muted';
		if (x === s.u) return s.outcome === 'skip' ? 'bad' : 'active';
		if (s.frontier.includes(x) && !s.processed.includes(x)) return 'candidate';
		if (s.processed.includes(x)) return 'visited';
		return undefined;
	}
	function edgeMark(s: TraversalState, a: number, b: number): Mark | undefined {
		if (s.mode === 'bfs') {
			if (s.u >= 0 && s.v >= 0 && isPair(a, b, s.u, s.v)) return 'active';
		} else {
			if (s.u >= 0 && s.outcome === null && s.pushed.length === 0 && isPair(a, b, s.u, s.parent[s.u])) return 'active';
			if (s.pushed.some((v) => isPair(a, b, s.u, v))) return 'candidate';
		}
		if (s.parent[b] === a || s.parent[a] === b) return isFinal(s) ? 'done' : 'visited';
		return undefined;
	}
	function sub(s: TraversalState, x: number) {
		if (s.mode === 'bfs') return s.dist[x] >= 0 ? `d=${s.dist[x]}` : undefined;
		const k = s.processed.indexOf(x);
		return k >= 0 ? `#${k + 1}` : undefined;
	}
	function graphNodes(s: TraversalState) {
		return Array.from({ length: s.n }, (_, x) => ({ id: x, label: x, ...pos[x], sub: sub(s, x), mark: nodeMark(s, x) }));
	}
	function graphEdges(s: TraversalState) {
		return s.edges.map(([a, b]) => ({ from: a, to: b, mark: edgeMark(s, a, b) }));
	}
	function frontierMarks(s: TraversalState) {
		const m: Record<number, Mark> = {};
		s.frontier.forEach((x, i) => {
			if (s.mode === 'dfs' && s.processed.includes(x)) m[i] = 'muted';
			else m[i] = 'candidate';
		});
		return m;
	}
	function arrayMarks(s: TraversalState) {
		const m: Record<number, Mark> = {};
		if (s.mode === 'bfs') {
			for (let x = 0; x < s.n; x += 1) {
				const mk = x === s.v && s.outcome === 'seen' ? 'range' : nodeMark(s, x);
				if (mk) m[x] = mk;
			}
		} else {
			s.processed.forEach((x, i) => (m[i] = isFinal(s) ? 'done' : x === s.u && s.outcome === null && s.pushed.length === 0 ? 'active' : 'visited'));
		}
		return m;
	}
</script>

{#key restored}
<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<div class="cpv-field">
			<span>{text.mode}</span>
			<div class="cpv-buttons" role="group" aria-label={text.mode}>
				<button type="button" aria-pressed={mode === 'bfs'} onclick={() => (mode = 'bfs')}>BFS</button>
				<button type="button" aria-pressed={mode === 'dfs'} onclick={() => (mode = 'dfs')}>DFS</button>
			</div>
		</div>
		<label class="cpv-field narrow">
			<span>{text.source}</span>
			<select bind:value={source}>
				{#each Array.from({ length: n }, (_, k) => k) as k}<option value={k}>{k}</option>{/each}
			</select>
		</label>
		<label class="cpv-field grow">
			<span>{text.edges}</span>
			<input type="text" bind:value={edgesText} aria-invalid={inputError} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<p class="cpv-error">{labels.invalidInput}</p>{/if}
	{/snippet}

	{#snippet visual(s: TraversalState)}
		<div class="cpv-stack">
			<div class="graph">
				<GraphView title={text.graph} nodes={graphNodes(s)} edges={graphEdges(s)} width={400} height={290} />
			</div>
			<div class="cpv-row">
				<div class="frontier">
					{#if s.frontier.length}
						<ArrayStrip
							title={s.mode === 'bfs' ? text.queue : text.stack}
							values={s.frontier}
							indexBase={null}
							marks={frontierMarks(s)}
							pointers={[s.mode === 'bfs' ? { at: 0, label: 'front' } : { at: s.frontier.length - 1, label: 'top' }]}
						/>
					{:else}
						<p class="empty"><span class="cpv-title-like">{s.mode === 'bfs' ? text.queue : text.stack}</span> {text.empty}</p>
					{/if}
				</div>
				<div>
					{#if s.mode === 'bfs'}
						<ArrayStrip title={text.dist} values={s.dist} marks={arrayMarks(s)} />
					{:else if s.processed.length}
						<ArrayStrip title={text.order} values={s.processed} indexBase={1} marks={arrayMarks(s)} />
					{:else}
						<p class="empty"><span class="cpv-title-like">{text.order}</span> {text.noneYet}</p>
					{/if}
				</div>
			</div>
			<Legend
				{lang}
				items={isFinal(s)
					? [{ mark: 'done', label: s.mode === 'bfs' ? text.finalBfs : text.finalDfs }]
					: s.mode === 'bfs'
					? [
							{ mark: 'active', label: text.legendBfs.active },
							{ mark: 'candidate', label: text.legendBfs.candidate },
							{ mark: 'visited', label: text.legendBfs.visited },
						]
					: [
							{ mark: 'active', label: text.legendDfs.active },
							{ mark: 'candidate', label: text.legendDfs.candidate },
							{ mark: 'visited', label: text.legendDfs.visited },
							{ mark: 'muted', label: text.legendDfs.muted },
							{ mark: 'bad', label: text.legendDfs.bad },
						]}
			/>
		</div>
	{/snippet}
</Player>
{/key}

<style>
	.graph {
		max-width: 30rem;
		margin-inline: auto;
		width: 100%;
	}
	.frontier {
		flex: 0 1 16rem;
		min-width: 14rem;
	}
	.empty {
		margin: 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-3);
	}
	.cpv-title-like {
		display: block;
		font-size: 11px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		margin-bottom: 0.3rem;
	}
</style>
