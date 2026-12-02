<script lang="ts">
	import { onMount } from 'svelte';
	import Player from '../kit/Player.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import Matrix from '../kit/Matrix.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { layoutTree } from '../kit/layout';
	import type { Mark } from '../kit/marks';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/graphs/bridges-articulation-lowlink.cpp?raw';
	import { EXAMPLE_EDGES, dfsParents, extractCode, lowlink, makeGraph, messages, parseEdges, randomEdges, type LowlinkState } from './lowlink';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					edgesHint: 'các cạnh dạng u-v, cách nhau bởi dấu phẩy; tối đa 10 đỉnh, 16 cạnh',
					graph: 'Đồ thị (vẽ theo cây DFS)',
					table: 'Bảng tin / low',
					stack: 'Ngăn xếp st (đỉnh ở bên phải)',
					sub: 'Số dưới mỗi đỉnh: tin / low',
					legend: { active: 'đang xét', visited: 'trên ngăn xếp / cạnh cây', done: 'đã xong (low đã chốt)', candidate: 'cạnh ngược', bad: 'cầu / khớp' },
				}
			: {
					edgesHint: 'edges as u-v, comma-separated; up to 10 vertices, 16 edges',
					graph: 'Graph (drawn as the DFS tree)',
					table: 'tin / low table',
					stack: 'Stack st (top on the right)',
					sub: 'Numbers under each vertex: tin / low',
					legend: { active: 'current', visited: 'on the stack / tree edge', done: 'finished (low is final)', candidate: 'back edge', bad: 'bridge / articulation point' },
				},
	);
	const code = extractCode(template);
	const HASH_KEY = '#lowlink=';
	const fmtEdges = (edges: [number, number][]) => edges.map(([u, v]) => `${u}-${v}`).join(', ');

	let edgeList = $state<[number, number][]>(EXAMPLE_EDGES.map(([u, v]) => [u, v]));
	let edgesText = $state(fmtEdges(EXAMPLE_EDGES));
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const graph = $derived(makeGraph(edgeList));
	const steps = $derived(collect(lowlink(graph, code)));

	function applyEdges() {
		const parsed = parseEdges(edgesText);
		if (!parsed) {
			inputError = true;
			return;
		}
		inputError = false;
		edgeList = parsed;
	}
	function randomize() {
		edgeList = randomEdges();
		edgesText = fmtEdges(edgeList);
		inputError = false;
	}
	function example() {
		edgeList = EXAMPLE_EDGES.map(([u, v]) => [u, v]);
		edgesText = fmtEdges(edgeList);
		inputError = false;
	}
	function encode(index: number) {
		return `${HASH_KEY}${edgeList.map(([u, v]) => `${u}-${v}`).join('.')}~${index}`;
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
		const [edgePart, stepPart] = decodeURIComponent(location.hash.slice(HASH_KEY.length)).split('~');
		const parsed = parseEdges((edgePart ?? '').replaceAll('.', ' '));
		if (!parsed) return;
		edgeList = parsed;
		edgesText = fmtEdges(parsed);
		startIndex = Math.max(0, Math.floor(Number(stepPart) || 0));
	});

	// Layout: the final DFS tree (a forest if the graph is disconnected), so back edges point upwards.
	let stageWidth = $state(520);
	// Draw at the real available width (up to 520 px) so labels keep their size on phones.
	const W = $derived(Math.round(Math.min(520, Math.max(280, stageWidth))));
	const RADIUS = 19;
	const layout = $derived.by(() => {
		const parent = dfsParents(graph);
		const tin = steps.at(-1)!.state.tin;
		const order = graph.labels.map((_, i) => i).sort((a, b) => tin[a] - tin[b]);
		const placed = layoutTree(order.map((i) => ({ id: i, parent: parent[i] === -1 ? null : parent[i] })));
		const maxX = Math.max(...[...placed.values()].map((p) => p.x));
		const maxDepth = Math.max(...[...placed.values()].map((p) => p.depth));
		const pos = graph.labels.map((_, i) => {
			const p = placed.get(i)!;
			return { x: maxX === 0 ? 0.5 : p.x / maxX, y: maxDepth === 0 ? 0.5 : p.depth / maxDepth };
		});
		const height = 70 + maxDepth * 78;
		const pad = RADIUS + 8;
		const px = (i: number) => pad + pos[i].x * (W - 2 * pad);
		const py = (i: number) => pad + pos[i].y * (height - 2 * pad);
		// Back edges: draw from the deeper end to the ancestor, bowed outwards so they never cross a vertex.
		const geometry = graph.edges.map(([u, v]) => {
			const [lo, hi] = pos[u].y >= pos[v].y ? [u, v] : [v, u];
			if (parent[u] === v || parent[v] === u) return { from: lo, to: hi, bend: 0 };
			const dx = px(hi) - px(lo);
			const dy = py(hi) - py(lo);
			const len = Math.hypot(dx, dy) || 1;
			const amount = Math.max(28, 0.3 * len);
			// Same normal as GraphView: a positive bend moves the midpoint by (-dy, dx) / len.
			const clearance = (sign: number) => {
				const mx = (px(lo) + px(hi)) / 2 + (sign * amount * -dy) / len / 2;
				const my = (py(lo) + py(hi)) / 2 + (sign * amount * dx) / len / 2;
				let best = Infinity;
				graph.labels.forEach((_, k) => {
					if (k !== lo && k !== hi) best = Math.min(best, Math.hypot(px(k) - mx, py(k) - my));
				});
				return best;
			};
			return { from: lo, to: hi, bend: clearance(1) >= clearance(-1) ? amount : -amount };
		});
		return { pos, height, geometry };
	});

	function nodeMark(s: LowlinkState, v: number): Mark | undefined {
		if (s.cur === v) return 'active';
		if (s.cut[v]) return 'bad';
		if (s.stack.includes(v)) return 'visited';
		if (s.finished[v]) return 'done';
		return undefined;
	}
	function edgeMark(s: LowlinkState, id: number): Mark | undefined {
		if (s.edge === id) return 'active';
		if (s.bridge[id]) return 'bad';
		if (s.kind[id] === 'tree') return 'visited';
		if (s.kind[id] === 'back') return 'candidate';
		return undefined;
	}
	const show = (x: number) => (x < 0 ? '–' : x);
</script>

<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.edgesHint})</span>
			<input type="text" bind:value={edgesText} aria-invalid={inputError} onkeydown={(e) => e.key === 'Enter' && applyEdges()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={applyEdges}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<p class="cpv-error">{labels.invalidInput}</p>{/if}
	{/snippet}

	{#snippet visual(s: LowlinkState)}
		<div class="cpv-stack">
			<div bind:clientWidth={stageWidth}>
				<GraphView
					title={text.graph}
					width={W}
					height={layout.height}
					radius={RADIUS}
					nodes={graph.labels.map((label, i) => ({
						id: i,
						label,
						...layout.pos[i],
						sub: s.tin[i] < 0 ? undefined : `${s.tin[i]} / ${s.low[i]}`,
						mark: nodeMark(s, i),
					}))}
					edges={layout.geometry.map((g, id) => ({ from: g.from, to: g.to, bend: g.bend, dashed: s.kind[id] === 'back', mark: edgeMark(s, id) }))}
				/>
				<p class="hint">{text.sub}</p>
			</div>
			<div class="cpv-row">
				<div class="table">
					<Matrix
						title={text.table}
						rows={[graph.labels.map((_, i) => show(s.tin[i])), graph.labels.map((_, i) => show(s.low[i]))]}
						rowHeaders={['tin', 'low']}
						colHeaders={graph.labels}
						cellWidth={34}
						cellHeight={30}
						marks={{
							...(s.changedTin >= 0 ? { [`0,${s.changedTin}`]: 'active' } : {}),
							...(s.changedLow >= 0 ? { [`1,${s.changedLow}`]: 'active' } : {}),
						}}
					/>
				</div>
				<div class="stack">
					<ArrayStrip
						title={text.stack}
						values={s.stack.length ? s.stack.map((v) => graph.labels[v]) : ['∅']}
						marks={s.stack.length ? { [s.stack.length - 1]: s.cur === s.stack.at(-1) ? 'active' : 'visited' } : { 0: 'muted' }}
						indexBase={null}
						cellWidth={34}
					/>
				</div>
			</div>
			<Legend
				{lang}
				items={[
					{ mark: 'active', label: text.legend.active },
					{ mark: 'visited', label: text.legend.visited },
					{ mark: 'done', label: text.legend.done },
					{ mark: 'candidate', label: text.legend.candidate },
					{ mark: 'bad', label: text.legend.bad },
				]}
			/>
		</div>
	{/snippet}
</Player>

<style>
	.hint {
		margin: 0.25rem 0 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-3);
	}
	.table {
		flex: 0 1 auto;
		min-width: 0;
		max-width: 100%;
	}
	.stack {
		flex: 1 1 10rem;
		min-width: 0;
		max-width: 22rem;
	}
</style>
