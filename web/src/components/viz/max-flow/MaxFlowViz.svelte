<script lang="ts">
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import Legend from '../kit/Legend.svelte';
	import { layeredLayout } from '../kit/layout';
	import type { Mark } from '../kit/marks';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/graphs/dinic.cpp?raw';
	import { EXAMPLE, TEMPLATE_EXAMPLE, dinic, extractCode, formatNetwork, messages, parseNetwork, randomNetwork, type FlowState, type Network } from './max-flow';
	import { decodeText, shareUrl } from '../kit/stepper/hash';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					hint: 'cạnh có hướng u-v:sức chứa, cần đỉnh s và t; tối đa 8 đỉnh, 14 cạnh',
					templateExample: 'Ví dụ trong template',
					example: 'Ví dụ ngõ cụt',
					graph: 'Mạng luồng (nhãn cạnh: luồng/sức chứa)',
					level: 'mức',
					total: 'Tổng luồng',
					paths: 'Các đường tăng luồng',
					phase: 'pha',
					none: 'chưa có',
					legend: { active: 'đang xét / đường đi hiện tại', candidate: 'trong hàng đợi / cạnh ngược (hoàn luồng)', visited: 'đã có mức / phía S', bad: 'nút thắt / cạnh của lát cắt', muted: 'ngoài đồ thị phân mức', done: 'cạnh đang có luồng' },
				}
			: {
					hint: 'directed edges u-v:capacity, needs vertices s and t; up to 8 vertices, 14 edges',
					templateExample: 'Example from the template',
					example: 'Dead-end example',
					graph: 'Flow network (edge label: flow/capacity)',
					level: 'level',
					total: 'Total flow',
					paths: 'Augmenting paths',
					phase: 'phase',
					none: 'none yet',
					legend: { active: 'current / path being built', candidate: 'in the queue / reverse edge (undo flow)', visited: 'has a level / side S', bad: 'bottleneck / cut edge', muted: 'not in the level graph', done: 'edge carrying flow' },
				},
	);
	const code = extractCode(template);
	const HASH_KEY = '#maxflow=';

	let net = $state<Network>(parseNetwork(EXAMPLE)!);
	let netText = $state(EXAMPLE);
	const ERROR: Record<Lang, string> = {
		en: 'Write each edge as from-to:capacity, for example s-a:3. Capacities are 1 to 99; s has an edge out, t has an edge in; no edge twice; up to 8 vertices and 14 edges.',
		vi: 'Viết mỗi cạnh dạng từ-đến:sức chứa, ví dụ s-a:3. Sức chứa từ 1 đến 99; s có cạnh đi ra, t có cạnh đi vào; không lặp cạnh; tối đa 8 đỉnh và 14 cạnh.',
	};
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const steps = $derived(collect(dinic(net, code)));

	function load(textIn: string) {
		const parsed = parseNetwork(textIn);
		if (!parsed) {
			inputError = true;
			return false;
		}
		inputError = false;
		net = parsed;
		netText = formatNetwork(parsed);
		return true;
	}
	const apply = () => load(netText);
	const randomize = () => load(randomNetwork());
	const example = () => load(EXAMPLE);
	const templateExample = () => load(TEMPLATE_EXAMPLE);

	function encode(index: number) {
		return `${HASH_KEY}${encodeURIComponent(formatNetwork(net).replaceAll(', ', '.'))}~${index}`;
	}
	async function share() {
		const url = shareUrl(encode(currentIndex));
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
		const [netPart, stepPart] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		if (!load((netPart ?? '').replaceAll('.', ', '))) {
			inputError = false;
			return;
		}
		startIndex = Math.max(0, Math.floor(Number(stepPart) || 0));
	});

	// Layout: columns by BFS distance from s in the original network, t always in the last column.
	let stageWidth = $state(560);
	const W = $derived(Math.round(Math.min(600, Math.max(300, stageWidth))));
	const H = 250;
	const RADIUS = 18;
	const layout = $derived.by(() => {
		const n = net.names.length;
		const dist = Array<number>(n).fill(-1);
		dist[net.s] = 0;
		const q = [net.s];
		while (q.length) {
			const u = q.shift()!;
			for (const e of net.edges) if (e.u === u && dist[e.v] < 0) (dist[e.v] = dist[u] + 1), q.push(e.v);
		}
		const col = dist.map((d) => (d < 0 ? 1 : d));
		col[net.s] = 0;
		const others = col.filter((_, v) => v !== net.t);
		col[net.t] = Math.max(dist[net.t], Math.max(...others) + 1);
		const layers: number[][] = Array.from({ length: col[net.t] + 1 }, () => []);
		col.forEach((c, v) => layers[c].push(v));
		const placed = layeredLayout(layers.filter((l) => l.length));
		const pos = net.names.map((_, v) => placed.get(v)!);
		const pad = RADIUS + 8;
		const px = (v: number) => pad + pos[v].x * (W - 2 * pad);
		const py = (v: number) => pad + pos[v].y * (H - 2 * pad);
		const has = new Set(net.edges.map((e) => `${e.u}>${e.v}`));
		const bends = net.edges.map((e) => {
			if (has.has(`${e.v}>${e.u}`)) return 16;
			const x1 = px(e.u);
			const y1 = py(e.u);
			const dx = px(e.v) - x1;
			const dy = py(e.v) - y1;
			const len = Math.hypot(dx, dy) || 1;
			// distance from every other vertex to the straight segment
			const near = (cx: number, cy: number) => {
				let best = Infinity;
				for (let k = 0; k < n; k++) {
					if (k === e.u || k === e.v) continue;
					const t = Math.max(0, Math.min(1, ((px(k) - x1) * dx + (py(k) - y1) * dy) / (len * len)));
					const qx = x1 + t * dx;
					const qy = y1 + t * dy;
					best = Math.min(best, Math.hypot(px(k) - qx - cx, py(k) - qy - cy));
				}
				return best;
			};
			if (near(0, 0) > RADIUS + 12) return 0;
			const amount = Math.max(34, 0.3 * len);
			const off = (sign: number) => near((sign * amount * -dy) / len / 2, (sign * amount * dx) / len / 2);
			return off(1) >= off(-1) ? amount : -amount;
		});
		return { pos, bends };
	});

	function nodeMark(s: FlowState, v: number): Mark | undefined {
		if (s.phase === 'cut') return s.sideS?.[v] ? 'visited' : undefined;
		if (s.cur === v) return 'active';
		if (s.phase === 'bfs') {
			if (s.queue.includes(v)) return 'candidate';
			if (s.level[v] >= 0) return 'visited';
			return undefined;
		}
		if (s.phase === 'dfs') {
			if (s.pathNodes.includes(v)) return 'visited';
			if (s.level[v] < 0) return 'muted';
		}
		return undefined;
	}
	function edgeMark(s: FlowState, id: number): Mark | undefined {
		if (s.phase === 'cut') return s.cutEdges?.[id] ? 'bad' : s.flow[id] > 0 ? 'done' : 'muted';
		if (s.hot.includes(id)) return s.phase === 'bfs' ? 'active' : 'bad';
		if (s.phase === 'dfs') {
			const arc = s.pathArcs.find((a) => a.edge === id);
			if (arc) return arc.forward ? 'active' : 'candidate';
			if (!s.usable[id]) return 'muted';
		}
		return undefined;
	}
</script>

<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input type="text" bind:value={netText} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{text.example}</button>
			<button type="button" onclick={templateExample}>{text.templateExample}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{ERROR[lang]}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: FlowState)}
		<div class="cpv-stack">
			<div bind:clientWidth={stageWidth}>
				<GraphView
					directed
					title={text.graph}
					width={W}
					height={H}
					radius={RADIUS}
					nodes={net.names.map((name, v) => ({
						id: v,
						label: name,
						...layout.pos[v],
						sub: s.level[v] >= 0 && s.phase !== 'start' ? `${text.level} ${s.level[v]}` : undefined,
						mark: nodeMark(s, v),
					}))}
					edges={net.edges.map((e, id) => ({
						from: e.u,
						to: e.v,
						label: `${s.flow[id]}/${e.cap}`,
						bend: layout.bends[id],
						mark: edgeMark(s, id),
					}))}
				/>
			</div>
			<div class="summary">
				<div class="total">
					<span class="label">{text.total}</span>
					<strong>{s.total}</strong>
				</div>
				<div class="paths">
					<span class="label">{text.paths}</span>
					{#if s.log.length}
						<ol>
							{#each s.log as item, k (k)}
								<li><span class="tag">{text.phase} {item.phase}</span> <code>{item.path}</code> <strong>+{item.pushed}</strong></li>
							{/each}
						</ol>
					{:else}
						<p class="none">{text.none}</p>
					{/if}
				</div>
			</div>
			<Legend
				{lang}
				items={[
					{ mark: 'active', label: text.legend.active },
					{ mark: 'candidate', label: text.legend.candidate },
					{ mark: 'visited', label: text.legend.visited },
					{ mark: 'bad', label: text.legend.bad },
					{ mark: 'muted', label: text.legend.muted },
					...(s.phase === 'cut' ? [{ mark: 'done' as const, label: text.legend.done }] : []),
				]}
			/>
		</div>
	{/snippet}
</Player>

<style>
	.summary {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.5rem;
		align-items: flex-start;
		font-size: var(--sl-text-sm);
	}
	.summary > * {
		margin: 0;
	}
	.summary .label {
		display: block;
		font-size: 11px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--sl-color-gray-2);
	}
	.total strong {
		font-size: 1.6rem;
		font-family: var(--sl-font-mono);
		color: var(--sl-color-white);
	}
	.paths {
		flex: 1 1 14rem;
		min-width: 0;
	}
	.paths ol {
		margin: 0.2rem 0 0;
		padding-left: 1.3rem;
	}
	.paths li {
		margin: 0.1rem 0 0;
	}
	.paths .tag {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.paths code {
		background: none;
		padding: 0;
	}
	.none {
		margin: 0.2rem 0 0;
		color: var(--sl-color-gray-2);
	}
</style>
