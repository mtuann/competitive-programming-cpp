<script lang="ts">
	import { onMount } from 'svelte';
	import Player from '../kit/Player.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/data-structures/segment-tree-iterative.cpp?raw';
	import {
		EXAMPLE_QUERY,
		EXAMPLE_UPDATE,
		EXAMPLE_VALUES,
		build,
		extractStruct,
		messages,
		nodeRange,
		padToPowerOfTwo,
		query,
		update,
		type Op,
		type SegTreeState,
	} from './segment-tree';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					op: 'Thao tác',
					query: 'Truy vấn đoạn query(l, r)',
					update: 'Cập nhật điểm set_value(pos, value)',
					build: 'Xây cây build(a)',
					valuesHint: 'tối đa 16 số; được thêm số 0 cho đủ lũy thừa của 2',
					tree: 'Cây phân đoạn',
					layout: 'Nút #i có hai con #2i và #2i+1; lá #(n+i) giữ a[i]; [lo,hi) là đoạn mà nút phủ.',
					array: 'Mảng a',
					frontier: 'nút cần phủ ở tầng này',
					current: 'nút đang xét',
					taken: 'đã cộng vào result',
					outside: 'ngoài đoạn truy vấn',
					computed: 'đã tính / đã cập nhật',
					final: 'kết quả cuối',
					invalid: 'Cần 1–16 số nguyên trong khoảng −999..999.',
					unknownNote: '? = chưa tính',
				}
			: {
					op: 'Operation',
					query: 'Range query query(l, r)',
					update: 'Point update set_value(pos, value)',
					build: 'Build build(a)',
					valuesHint: 'up to 16 numbers; zero-padded to a power of two',
					tree: 'Segment tree',
					layout: 'Node #i has children #2i and #2i+1; leaf #(n+i) holds a[i]; [lo,hi) is the range a node covers.',
					array: 'Array a',
					frontier: 'nodes still to cover at this level',
					current: 'current node',
					taken: 'added to result',
					outside: 'outside the query',
					computed: 'computed / updated',
					final: 'final',
					invalid: 'Enter 1–16 integers in −999..999.',
					unknownNote: '? = not computed yet',
				},
	);
	const code = extractStruct(template);
	const HASH_KEY = '#segment-tree=';

	let values = $state([...EXAMPLE_VALUES]);
	let valuesText = $state(EXAMPLE_VALUES.join(', '));
	let inputError = $state(false);
	let op = $state<Op>('query');
	let ql = $state(EXAMPLE_QUERY[0]);
	let qr = $state(EXAMPLE_QUERY[1]);
	let pos = $state(EXAMPLE_UPDATE.pos);
	let newValue = $state(EXAMPLE_UPDATE.value);
	let startIndex = $state(0);
	// Player honours initialIndex only for its first steps, so remount it once the hash has been read.
	let playerKey = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const n = $derived(values.length);
	const L = $derived(Math.min(Math.max(ql, 0), n - 1));
	const R = $derived(Math.min(Math.max(qr, L + 1), n));
	const P = $derived(Math.min(Math.max(pos, 0), n - 1));
	const V = $derived(Number.isFinite(newValue) ? Math.max(-999, Math.min(999, Math.trunc(newValue))) : 0);
	const steps = $derived(
		collect(op === 'build' ? build(values, code) : op === 'query' ? query(values, L, R, code) : update(values, P, V, code)),
	);

	function parse(raw: string): number[] | null {
		const parsed = raw
			.split(/[\s,;]+/)
			.filter(Boolean)
			.map(Number);
		if (parsed.length === 0 || parsed.length > 16) return null;
		if (parsed.some((v) => !Number.isInteger(v) || Math.abs(v) > 999)) return null;
		return padToPowerOfTwo(parsed);
	}
	function applyValues() {
		const parsed = parse(valuesText);
		inputError = parsed === null;
		if (!parsed) return;
		values = parsed;
		valuesText = parsed.join(', ');
	}
	function randomize() {
		const size = Math.random() < 0.25 ? 4 : 8;
		values = Array.from({ length: size }, () => 1 + Math.floor(Math.random() * 9));
		valuesText = values.join(', ');
		ql = Math.floor(Math.random() * size);
		qr = ql + 1 + Math.floor(Math.random() * (size - ql));
		pos = Math.floor(Math.random() * size);
		newValue = 1 + Math.floor(Math.random() * 15);
		inputError = false;
	}
	function example() {
		values = [...EXAMPLE_VALUES];
		valuesText = values.join(', ');
		op = 'query';
		[ql, qr] = EXAMPLE_QUERY;
		pos = EXAMPLE_UPDATE.pos;
		newValue = EXAMPLE_UPDATE.value;
		inputError = false;
	}

	function encode(index: number) {
		const head = op === 'build' ? 'b' : op === 'query' ? `q.${L}.${R}` : `u.${P}.${V}`;
		return `${HASH_KEY}${head}~${values.join('_')}~${index}`;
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
		const [head, valuePart, stepPart] = decodeURIComponent(location.hash.slice(HASH_KEY.length)).split('~');
		const parsed = parse((valuePart ?? '').replaceAll('_', ' '));
		if (parsed) {
			values = parsed;
			valuesText = parsed.join(', ');
		}
		const [kind, x, y] = (head ?? '').split('.').map((t, k) => (k === 0 ? t : Number(t))) as [string, number, number];
		if (kind === 'b') op = 'build';
		else if (kind === 'q' && Number.isInteger(x) && Number.isInteger(y)) {
			op = 'query';
			ql = x;
			qr = y;
		} else if (kind === 'u' && Number.isInteger(x) && Number.isInteger(y)) {
			op = 'update';
			pos = x;
			newValue = y;
		}
		startIndex = Math.max(0, Math.trunc(Number(stepPart)) || 0);
		playerKey += 1;
	});

	// Tree nodes and array cells share one horizontal pitch so each leaf sits right above its array cell.
	const NODE_W = $derived(n <= 8 ? 60 : 64);
	function nodes(s: SegTreeState) {
		const unknown = new Set(s.unknown);
		return Array.from({ length: 2 * s.n - 1 }, (_, k) => {
			const i = k + 1;
			const [lo, hi] = nodeRange(i, s.n);
			return {
				id: i,
				parent: i > 1 ? i >> 1 : null,
				label: unknown.has(i) ? '?' : s.tree[i],
				sub: i >= s.n ? `#${i}` : `#${i} [${lo},${hi})`,
				mark: s.nodeMarks[i] as Mark | undefined,
				edgeMark: s.edgeMarks[i] as Mark | undefined,
				badge: s.badges[i],
			};
		});
	}
	const legend = $derived(
		op === 'query'
			? [
					{ mark: 'range' as const, label: text.frontier },
					{ mark: 'active' as const, label: text.current },
					{ mark: 'done' as const, label: text.taken },
					{ mark: 'muted' as const, label: text.outside },
				]
			: [
					{ mark: 'active' as const, label: text.current },
					{ mark: 'visited' as const, label: text.computed },
					{ mark: 'done' as const, label: text.final },
				],
	);
</script>

{#key playerKey}
<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field">
			<span>{text.op}</span>
			<select bind:value={op}>
				<option value="query">{text.query}</option>
				<option value="update">{text.update}</option>
				<option value="build">{text.build}</option>
			</select>
		</label>
		{#if op === 'query'}
			<label class="cpv-field narrow">
				<span>l</span>
				<select bind:value={ql}>
					{#each Array.from({ length: n }, (_, k) => k) as k}<option value={k}>{k}</option>{/each}
				</select>
			</label>
			<label class="cpv-field narrow">
				<span>r ({lang === 'vi' ? 'không lấy' : 'exclusive'})</span>
				<select bind:value={qr}>
					{#each Array.from({ length: n - L }, (_, k) => L + k + 1) as k}<option value={k}>{k}</option>{/each}
				</select>
			</label>
		{:else if op === 'update'}
			<label class="cpv-field narrow">
				<span>pos</span>
				<select bind:value={pos}>
					{#each Array.from({ length: n }, (_, k) => k) as k}<option value={k}>{k}</option>{/each}
				</select>
			</label>
			<label class="cpv-field narrow">
				<span>value</span>
				<input type="number" bind:value={newValue} min="-999" max="999" />
			</label>
		{/if}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.valuesHint})</span>
			<input
				type="text"
				bind:value={valuesText}
				aria-invalid={inputError}
				onkeydown={(e) => e.key === 'Enter' && applyValues()}
			/>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={applyValues}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<p class="cpv-error">{text.invalid}</p>{/if}
	{/snippet}

	{#snippet visual(s: SegTreeState)}
		<div class="cpv-stack">
			<div class="scroller"><div class="aligned">
				<TreeView title={text.tree} nodes={nodes(s)} nodeWidth={NODE_W} />
				<ArrayStrip title={text.array} values={s.a} marks={s.cellMarks} cellWidth={NODE_W + 4} />
			</div></div>
			<p class="stats">
				{#if s.result !== null}<span>result = <b>{s.result}</b></span>{/if}
				<span>n = <b>{s.n}</b></span>
				{#if s.unknown.length}<span>{text.unknownNote}</span>{/if}
			</p>
			<p class="key">{text.layout}</p>
			<Legend {lang} items={legend} />
		</div>
	{/snippet}
</Player>
{/key}

<style>
	.scroller {
		overflow-x: auto;
		min-width: 0;
	}
	.aligned {
		display: grid;
		gap: 0.5rem;
		/* keep node labels readable on phones: the stage scrolls sideways instead of shrinking the tree */
		min-width: 27rem;
	}
	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.25rem;
		margin: 0;
		font-family: var(--sl-font-mono);
		font-size: var(--sl-text-sm);
		color: var(--sl-color-gray-2);
	}
	.key {
		margin: 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-3);
	}
	.stats b {
		color: var(--sl-color-white);
	}
</style>
