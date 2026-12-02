<script lang="ts">
	import { onMount } from 'svelte';
	import Player from '../kit/Player.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Mark } from '../kit/marks';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/data-structures/segment-tree-lazy-range-add-sum.cpp?raw';
	import {
		EXAMPLE_OPS,
		EXAMPLE_VALUES,
		MAX_N,
		extractStruct,
		formatOps,
		messages,
		parseOps,
		run,
		type LazyState,
		type Op,
	} from './lazy-segment-tree';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					values: `Mảng a (tối đa ${MAX_N} số)`,
					ops: 'Thao tác (add l r delta; sum l r — đoạn nửa mở [l, r))',
					tree: 'Cây phân đoạn',
					key: ['số lớn = sum[v]', '[lx, rx) = đoạn của nút', '+k = nhãn chờ (lazy[v])'],
					array: 'Mảng a (giá trị thật lúc này)',
					legend: { active: 'nút đang xét', visited: 'trên đường đệ quy', done: 'nằm trọn trong [l, r)', candidate: 'vừa nhận nhãn', muted: 'nằm ngoài [l, r)' },
				}
			: {
					values: `Array a (up to ${MAX_N} numbers)`,
					ops: 'Operations (add l r delta; sum l r — half-open [l, r))',
					tree: 'Segment tree',
					key: ['big number = sum[v]', '[lx, rx) = node segment', '+k = pending tag (lazy[v])'],
					array: 'Array a (true values right now)',
					legend: { active: 'current node', visited: 'on the recursion path', done: 'fully inside [l, r)', candidate: 'just received a tag', muted: 'outside [l, r)' },
				},
	);
	const code = extractStruct(template);
	const HASH_KEY = '#lazy-segment-tree=';

	let values = $state([...EXAMPLE_VALUES]);
	let ops = $state<Op[]>(parseOps(EXAMPLE_OPS, EXAMPLE_VALUES.length)!);
	let valuesText = $state(EXAMPLE_VALUES.join(', '));
	let opsText = $state(EXAMPLE_OPS);
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);
	/** Bumped after restoring a shared link: remounts the Player so it opens at `startIndex` for the restored input. */
	let restored = $state(0);

	const steps = $derived(collect(run(values, ops, code)));

	function parseValues(t: string): number[] | null {
		const parsed = t
			.split(/[\s,;]+/)
			.filter(Boolean)
			.map(Number);
		if (parsed.length === 0 || parsed.length > MAX_N || parsed.some((x) => !Number.isInteger(x) || Math.abs(x) > 99)) return null;
		return parsed;
	}
	function apply() {
		const v = parseValues(valuesText);
		const o = v ? parseOps(opsText, v.length) : null;
		if (!v || !o) {
			inputError = true;
			return;
		}
		inputError = false;
		values = v;
		ops = o;
	}
	function randomize() {
		const n = 6 + Math.floor(Math.random() * 5);
		const r = (m: number) => Math.floor(Math.random() * m);
		const v = Array.from({ length: n }, () => 1 + r(9));
		const l1 = r(n - 2);
		const r1 = l1 + 2 + r(n - l1 - 1);
		const l2 = r(n - 1);
		const r2 = l2 + 1 + r(n - l2);
		const o: Op[] = [
			{ kind: 'add', l: l1, r: Math.min(r1, n), delta: 1 + r(5) },
			{ kind: 'sum', l: l2, r: r2 },
		];
		values = v;
		ops = o;
		valuesText = v.join(', ');
		opsText = formatOps(o);
		inputError = false;
	}
	function example() {
		values = [...EXAMPLE_VALUES];
		ops = parseOps(EXAMPLE_OPS, EXAMPLE_VALUES.length)!;
		valuesText = values.join(', ');
		opsText = EXAMPLE_OPS;
		inputError = false;
	}

	function encode(index: number) {
		return `${HASH_KEY}${values.join('.')}~${encodeURIComponent(formatOps(ops))}~${index}`;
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
		const [valuePart, opsPart, stepPart] = location.hash.slice(HASH_KEY.length).split('~');
		const v = parseValues((valuePart ?? '').replace(/\./g, ','));
		let o: Op[] | null = null;
		try {
			o = v ? parseOps(decodeURIComponent(opsPart ?? ''), v.length) : null;
		} catch {
			o = null;
		}
		if (!v || !o) return;
		values = v;
		ops = o;
		valuesText = v.join(', ');
		opsText = formatOps(o);
		startIndex = Math.max(0, Number(stepPart) || 0);
		restored += 1;
	});

	function nodeMark(s: LazyState, v: number): Mark | undefined {
		if (s.active === v) return s.skipped.includes(v) ? 'muted' : 'active';
		if (s.pushedTo.includes(v)) return 'candidate';
		if (s.covered.includes(v)) return 'done';
		if (s.path.includes(v)) return 'visited';
		if (s.skipped.includes(v)) return 'muted';
		return undefined;
	}
	const fmt = (d: number) => (d > 0 ? `+${d}` : `${d}`);

	function treeNodes(s: LazyState) {
		const out = [];
		for (let v = 1; v < s.seg.length; v += 1) {
			const seg = s.seg[v];
			if (!seg) continue;
			const onPath = s.path.includes(v >> 1) && (s.path.includes(v) || s.active === v);
			out.push({
				id: v,
				parent: v === 1 ? null : v >> 1,
				label: s.sum[v],
				sub: `[${seg[0]},${seg[1]})`,
				badge: s.lazy[v] ? fmt(s.lazy[v]) : undefined,
				mark: nodeMark(s, v),
				edgeMark: (onPath ? 'visited' : undefined) as Mark | undefined,
			});
		}
		return out;
	}
	function cellMarks(s: LazyState) {
		const m: Record<number, Mark> = {};
		for (const v of s.covered) {
			const [lx, rx] = s.seg[v]!;
			for (let i = lx; i < rx; i += 1) m[i] = 'done';
		}
		if (s.active) {
			const [lx, rx] = s.seg[s.active]!;
			const mark = s.skipped.includes(s.active) ? 'muted' : s.covered.includes(s.active) ? 'done' : 'active';
			for (let i = lx; i < rx; i += 1) m[i] = mark;
		}
		return m;
	}
</script>

{#key restored}
<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field">
			<span>{text.values}</span>
			<input type="text" bind:value={valuesText} aria-invalid={inputError} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field grow">
			<span>{text.ops}</span>
			<input type="text" bind:value={opsText} aria-invalid={inputError} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<p class="cpv-error">{labels.invalidInput}</p>{/if}
	{/snippet}

	{#snippet visual(s: LazyState)}
		<div class="cpv-stack">
			<div>
				<TreeView title={text.tree} nodes={treeNodes(s)} />
				<p class="key">{#each text.key as k}<span>{k}</span>{/each}</p>
			</div>
			<ArrayStrip
				title={text.array}
				values={s.a}
				marks={cellMarks(s)}
				bracket={s.op ? [s.op.l, s.op.r - 1] : null}
				bracketLabel={s.op ? `[${s.op.l}, ${s.op.r})` : ''}
			/>
			<Legend
				{lang}
				items={[
					{ mark: 'active', label: text.legend.active },
					{ mark: 'visited', label: text.legend.visited },
					{ mark: 'done', label: text.legend.done },
					{ mark: 'candidate', label: text.legend.candidate },
					{ mark: 'muted', label: text.legend.muted },
				]}
			/>
		</div>
	{/snippet}
</Player>
{/key}

<style>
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
