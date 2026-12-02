<script lang="ts">
	import { onMount } from 'svelte';
	import Player from '../kit/Player.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Mark } from '../kit/marks';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/graphs/euler-tour-subtree.cpp?raw';
	import {
		EXAMPLE_EDGES,
		EXAMPLE_QUERY,
		EXAMPLE_VALUES,
		MAX_N,
		extractStruct,
		formatEdges,
		messages,
		parseEdges,
		run,
		type EulerState,
	} from './euler-tour';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					edges: `Cạnh của cây (tối đa ${MAX_N} đỉnh, gốc 0)`,
					values: 'Giá trị các đỉnh 0, 1, 2, …',
					focus: 'subtree_sum(u)',
					setNode: 'point_set: đỉnh',
					setValue: 'giá trị mới',
					tree: 'Cây có gốc',
					treeKey: ['[tin, tout) dưới mỗi đỉnh', '· = chưa tính'],
					order: 'Mảng order theo thứ tự vào',
					orderKey: ['số lớn = đỉnh order[t]', 'số nhỏ = giá trị của đỉnh', 'số dưới ô = t'],
					stack: 'Ngăn xếp (đỉnh ở bên phải)',
					emptyStack: 'Ngăn xếp rỗng',
					subtree: 'cây con',
					legend: { active: 'đang xét', visited: 'trong ngăn xếp', done: 'đã có tout', candidate: 'vừa đẩy vào', range: 'cây con đang hỏi' },
				}
			: {
					edges: `Tree edges (up to ${MAX_N} nodes, root 0)`,
					values: 'Values of nodes 0, 1, 2, …',
					focus: 'subtree_sum(u)',
					setNode: 'point_set: node',
					setValue: 'new value',
					tree: 'Rooted tree',
					treeKey: ['[tin, tout) under each node', '· = not known yet'],
					order: 'Array order (entry order)',
					orderKey: ['big number = node order[t]', 'small number = its value', 'below = t'],
					stack: 'Stack (top on the right)',
					emptyStack: 'Stack is empty',
					subtree: 'subtree',
					legend: { active: 'current', visited: 'on the stack', done: 'has tout', candidate: 'just pushed', range: 'subtree being asked' },
				},
	);
	const code = extractStruct(template);
	const HASH_KEY = '#euler-tour=';

	let edges = $state<[number, number][]>(EXAMPLE_EDGES.map((e) => [...e] as [number, number]));
	let values = $state([...EXAMPLE_VALUES]);
	let edgesText = $state(formatEdges(EXAMPLE_EDGES));
	let valuesText = $state(EXAMPLE_VALUES.join(', '));
	let focus = $state(EXAMPLE_QUERY.focus);
	let setNode = $state(EXAMPLE_QUERY.setNode);
	let setValue = $state(EXAMPLE_QUERY.setValue);
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);
	/** Bumped after restoring a shared link: remounts the Player so it opens at `startIndex` for the restored input. */
	let restored = $state(0);

	const n = $derived(edges.length + 1);
	const steps = $derived(
		collect(
			run(edges, values, { focus: Math.min(focus, n - 1), setNode: Math.min(setNode, n - 1), setValue: Number.isInteger(setValue) ? setValue : 0 }, code),
		),
	);

	function parseValues(t: string, count: number): number[] | null {
		const parsed = t
			.split(/[\s,;]+/)
			.filter(Boolean)
			.map(Number);
		if (parsed.length !== count || parsed.some((x) => !Number.isInteger(x) || Math.abs(x) > 99)) return null;
		return parsed;
	}
	function apply() {
		const e = parseEdges(edgesText);
		const v = e ? parseValues(valuesText, e.length + 1) : null;
		if (!e || !v) {
			inputError = true;
			return;
		}
		inputError = false;
		edges = e;
		values = v;
		focus = Math.min(focus, e.length);
		setNode = Math.min(setNode, e.length);
	}
	function randomize() {
		const count = 6 + Math.floor(Math.random() * 4);
		const e: [number, number][] = Array.from({ length: count - 1 }, (_, i) => [Math.floor(Math.random() * (i + 1)), i + 1]);
		edges = e;
		values = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 9));
		edgesText = formatEdges(e);
		valuesText = values.join(', ');
		focus = 1 + Math.floor(Math.random() * (count - 1));
		setNode = Math.floor(Math.random() * count);
		setValue = 1 + Math.floor(Math.random() * 9);
		inputError = false;
	}
	function example() {
		edges = EXAMPLE_EDGES.map((e) => [...e] as [number, number]);
		values = [...EXAMPLE_VALUES];
		edgesText = formatEdges(edges);
		valuesText = values.join(', ');
		focus = EXAMPLE_QUERY.focus;
		setNode = EXAMPLE_QUERY.setNode;
		setValue = EXAMPLE_QUERY.setValue;
		inputError = false;
	}

	function encode(index: number) {
		return `${HASH_KEY}${edges.map(([a, b]) => `${a}-${b}`).join('.')}~${values.join('.')}~${focus}.${setNode}.${setValue}~${index}`;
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
		const [edgePart, valuePart, queryPart, stepPart] = location.hash.slice(HASH_KEY.length).split('~');
		const e = parseEdges((edgePart ?? '').replace(/\./g, ' '));
		const v = e ? parseValues((valuePart ?? '').replace(/\./g, ','), e.length + 1) : null;
		const q = (queryPart ?? '').split('.').map(Number);
		if (!e || !v || q.length !== 3 || !q.every(Number.isInteger) || q[0] < 0 || q[1] < 0 || q[0] > e.length || q[1] > e.length || Math.abs(q[2]) > 99) return;
		edges = e;
		values = v;
		edgesText = formatEdges(e);
		valuesText = v.join(', ');
		[focus, setNode, setValue] = q;
		startIndex = Math.max(0, Number(stepPart) || 0);
		restored += 1;
	});

	const inSubtree = (s: EulerState, x: number, root: number) => {
		for (let y = x; y !== -1; y = s.parent[y]) if (y === root) return true;
		return false;
	};

	function nodeMark(s: EulerState, x: number): Mark | undefined {
		if (s.phase !== 'dfs') {
			if (s.phase === 'update' && x === s.changed) return 'active';
			if (s.phase === 'query' && x === s.focus) return 'active';
			return inSubtree(s, x, s.focus) ? 'range' : undefined;
		}
		if (x === s.u) return 'active';
		if (x === s.v && s.stack.at(-1) === x) return 'candidate';
		if (s.stack.includes(x)) return 'visited';
		if (s.tout[x] >= 0) return 'done';
		return undefined;
	}
	function edgeMark(s: EulerState, x: number): Mark | undefined {
		if (s.phase !== 'dfs') return s.parent[x] !== -1 && inSubtree(s, x, s.focus) && x !== s.focus ? 'visited' : undefined;
		if (x === s.v && s.stack.at(-1) === x) return 'candidate';
		if (s.stack.includes(x)) return 'visited';
		if (s.tout[x] >= 0) return 'done';
		return undefined;
	}
	function stackMarks(s: EulerState) {
		const m: Record<number, Mark> = {};
		s.stack.forEach((x, i) => (m[i] = x === s.u ? 'active' : 'visited'));
		if (s.v >= 0 && s.stack.at(-1) === s.v) m[s.stack.length - 1] = 'candidate';
		return m;
	}
	const show = (t: number) => (t >= 0 ? String(t) : '·');

	function treeNodes(s: EulerState) {
		// feed nodes in pre-order so the layout keeps the DFS child order
		const out: { id: number; parent: number | null; label: number; sub: string; mark?: Mark; edgeMark?: Mark }[] = [];
		const visit = (x: number) => {
			out.push({
				id: x,
				parent: s.parent[x] === -1 ? null : s.parent[x],
				label: x,
				sub: `[${show(s.tin[x])},${show(s.tout[x])})`,
				mark: nodeMark(s, x),
				edgeMark: edgeMark(s, x),
			});
			for (const c of s.children[x]) visit(c);
		};
		visit(0);
		return out;
	}

	function orderMarks(s: EulerState) {
		const m: Record<number, Mark> = {};
		for (let t = 0; t < s.n; t += 1) {
			const x = s.order[t];
			if (x < 0) continue;
			m[t] = nodeMark(s, x) ?? (s.phase === 'dfs' ? 'visited' : 'muted');
		}
		return m;
	}
	function bracket(s: EulerState): [number, number] | null {
		if (s.phase !== 'dfs') return [s.tin[s.focus], s.tout[s.focus] - 1];
		if (s.u >= 0 && s.tout[s.u] >= 0 && !s.stack.includes(s.u)) return [s.tin[s.u], s.tout[s.u] - 1];
		return null;
	}
	function bracketLabel(s: EulerState) {
		const x = s.phase !== 'dfs' ? s.focus : s.u;
		const base = `${text.subtree}(${x}) = [${s.tin[x]}, ${s.tout[x]})`;
		return s.phase === 'query' && s.result !== null ? `${base} → Σ = ${s.result}` : base;
	}
</script>

{#key restored}
<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.edges}</span>
			<input type="text" bind:value={edgesText} aria-invalid={inputError} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field grow">
			<span>{text.values}</span>
			<input type="text" bind:value={valuesText} aria-invalid={inputError} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field narrow">
			<span>{text.focus}</span>
			<select bind:value={focus}>
				{#each Array.from({ length: n }, (_, k) => k) as k}<option value={k}>{k}</option>{/each}
			</select>
		</label>
		<label class="cpv-field narrow">
			<span>{text.setNode}</span>
			<select bind:value={setNode}>
				{#each Array.from({ length: n }, (_, k) => k) as k}<option value={k}>{k}</option>{/each}
			</select>
		</label>
		<label class="cpv-field narrow">
			<span>{text.setValue}</span>
			<input type="number" bind:value={setValue} min="-99" max="99" />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<p class="cpv-error">{labels.invalidInput}</p>{/if}
	{/snippet}

	{#snippet visual(s: EulerState)}
		<div class="cpv-stack">
			<div class="cpv-row">
				<div class="tree">
					<TreeView title={text.tree} nodes={treeNodes(s)} />
					<p class="key">{#each text.treeKey as k}<span>{k}</span>{/each}</p>
				</div>
				{#if s.phase === 'dfs'}
					<div class="stack">
						{#if s.stack.length}
							<ArrayStrip
								title={text.stack}
								values={s.stack}
								indexBase={null}
								marks={stackMarks(s)}
							/>
						{:else}
							<p class="key">{text.emptyStack}</p>
						{/if}
					</div>
				{/if}
			</div>
			<div>
			<ArrayStrip
				title={text.order}
				values={s.order.map((x) => (x >= 0 ? x : ''))}
				subs={s.order.map((x) => (x >= 0 ? s.value[x] : undefined))}
				marks={orderMarks(s)}
				pointers={s.phase === 'dfs' && s.timer < s.n ? [{ at: s.timer, label: 'timer' }] : []}
				bracket={bracket(s)}
				bracketLabel={bracket(s) ? bracketLabel(s) : ''}
			/>
			<p class="key">{#each text.orderKey as k}<span>{k}</span>{/each}</p>
			</div>
			<Legend
				{lang}
				items={s.phase === 'dfs'
					? [
							{ mark: 'active', label: text.legend.active },
							{ mark: 'candidate', label: text.legend.candidate },
							{ mark: 'visited', label: text.legend.visited },
							{ mark: 'done', label: text.legend.done },
						]
					: [
							{ mark: 'active', label: text.legend.active },
							{ mark: 'range', label: text.legend.range },
						]}
			/>
		</div>
	{/snippet}
</Player>
{/key}

<style>
	.tree {
		flex: 1 1 16rem;
		max-width: 26rem;
	}
	.stack {
		flex: 0 1 12rem;
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 0.1rem 1rem;
		margin: 0.4rem 0 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-3);
		font-family: var(--sl-font-mono);
	}
</style>
