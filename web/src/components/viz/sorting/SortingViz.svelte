<script lang="ts">
	import { scrollRegion } from '../kit/scroll-region';
	import { svgFit } from '../kit/fit';
	import '../kit/kit.css';
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import source from '../../../../../solutions/foundations/sorting/moviefestival.cpp?raw';
	import { decodeText, shareUrl } from '../kit/stepper/hash';
	import {
		codeFor,
		EXAMPLE,
		extractSolution,
		MAX_MOVIES,
		movieFestival,
		messages,
		parseMovies,
		PRESETS,
		type PresetName,
		type SortingState,
		type SortKey,
		type TieRule,
	} from './sorting';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					key: 'Sắp theo',
					end: 'thời điểm kết thúc (đúng)',
					start: 'thời điểm bắt đầu',
					length: 'độ dài',
					test: 'Phép thử start ? last_finish',
					preset: 'Bộ dữ liệu',
					presets: {
						example: 'ví dụ 6 phim',
						exercise: 'bài tập có hướng dẫn',
						start: 'phản ví dụ: bắt đầu sớm nhất',
						length: 'phản ví dụ: ngắn nhất trước',
						tie: 'phản ví dụ: > (mẫu CSES)',
						fooled: 'độ dài: loại nhầm',
						custom: 'tự nhập',
					},
					hint: 'các cặp "a b", tối đa 12 phim, 0 ≤ a < b ≤ 99',
					errors: {
						odd: 'Số lượng số phải chẵn: mỗi phim là một cặp "a b".',
						count: 'Cần từ 1 đến 12 phim.',
						range: 'Mọi thời điểm phải là số nguyên từ 0 đến 99.',
						order: 'Mỗi phim cần a < b (phim [a, b) phải dài hơn 0).',
					},
					titleInput: 'thứ tự input',
					titleSorted: 'sau khi sắp xếp',
					current: 'đang xét',
					taken: 'được chọn',
					rejected: 'bị loại',
					optimal: 'một cách chọn tối ưu (vét cạn)',
					optimum: 'tối ưu',
				}
			: {
					key: 'Sort by',
					end: 'end time (correct)',
					start: 'start time',
					length: 'length',
					test: 'Test start ? last_finish',
					preset: 'Input set',
					presets: {
						example: 'worked example (6 movies)',
						exercise: 'guided exercise',
						start: 'counterexample: earliest start',
						length: 'counterexample: shortest first',
						tie: 'counterexample: > (CSES sample)',
						fooled: 'length order: false reject',
						custom: 'custom',
					},
					hint: 'pairs "a b", up to 12 movies, 0 ≤ a < b ≤ 99',
					errors: {
						odd: 'Enter an even count of numbers: each movie is a pair "a b".',
						count: 'Enter between 1 and 12 movies.',
						range: 'Every time must be an integer from 0 to 99.',
						order: 'Each movie needs a < b (the movie [a, b) must have positive length).',
					},
					titleInput: 'input order',
					titleSorted: 'after sorting',
					current: 'being examined',
					taken: 'taken',
					rejected: 'rejected',
					optimal: 'an optimal choice (brute force)',
					optimum: 'optimum',
				},
	);
	const base = extractSolution(source);
	const HASH_KEY = '#sorting=';
	const KEYS: SortKey[] = ['end', 'start', 'length'];
	const PRESET_NAMES = Object.keys(PRESETS) as PresetName[];

	const fmt = (p: [number, number][]) => p.map(([a, b]) => `${a} ${b}`).join(', ');

	let pairs = $state<[number, number][]>(EXAMPLE.map(([a, b]) => [a, b]));
	let pairsText = $state(fmt(EXAMPLE));
	let preset = $state<PresetName | 'custom'>('example');
	let key = $state<SortKey>('end');
	let tie = $state<TieRule>('>=');
	let inputError = $state<'' | 'odd' | 'count' | 'range' | 'order'>('');
	let startIndex = $state(0);
	let playerKey = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const code = $derived(codeFor(base, key, tie));
	const steps = $derived(collect(movieFestival(pairs, key, tie, code)));

	function setPairs(p: [number, number][]) {
		pairs = p.map(([a, b]) => [a, b]);
		pairsText = fmt(p);
		inputError = '';
	}
	function applyPairs() {
		const parsed = parseMovies(pairsText);
		if ('error' in parsed) {
			inputError = parsed.error;
			return;
		}
		inputError = '';
		pairs = parsed.pairs;
		preset = PRESET_NAMES.find((name) => fmt(PRESETS[name]) === fmt(parsed.pairs)) ?? 'custom';
	}
	function choosePreset(name: PresetName | 'custom') {
		preset = name;
		if (name === 'custom') return;
		setPairs(PRESETS[name]);
		// A named set also selects the key and test it is a counterexample for.
		key = name === 'start' ? 'start' : name === 'length' || name === 'fooled' ? 'length' : 'end';
		tie = name === 'tie' ? '>' : '>=';
	}
	function randomize() {
		const n = 5 + Math.floor(Math.random() * 4);
		const p: [number, number][] = Array.from({ length: n }, () => {
			const a = Math.floor(Math.random() * 12);
			return [a, a + 1 + Math.floor(Math.random() * 5)];
		});
		setPairs(p);
		preset = 'custom';
	}
	function example() {
		key = 'end';
		tie = '>=';
		choosePreset('example');
	}

	function encode(index: number) {
		return `${HASH_KEY}${key}~${tie === '>=' ? 'ge' : 'gt'}~${pairs.map(([a, b]) => `${a}-${b}`).join('.')}~${index}`;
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
		const [keyPart, tiePart, pairPart, stepPart] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		if ((KEYS as string[]).includes(keyPart)) key = keyPart as SortKey;
		if (tiePart === 'ge' || tiePart === 'gt') tie = tiePart === 'ge' ? '>=' : '>';
		const parsed = parseMovies((pairPart ?? '').replace(/[-.]/g, ' '));
		if (!('error' in parsed)) {
			setPairs(parsed.pairs);
			preset = PRESET_NAMES.find((name) => fmt(PRESETS[name]) === fmt(parsed.pairs)) ?? 'custom';
		}
		startIndex = Math.max(0, Math.trunc(Number(stepPart)) || 0);
		playerKey += 1;
	});

	// ---- drawing ----
	const LABEL_W = 70;
	const RIGHT_W = 30;
	let boxW = $state(460);
	const axisW = $derived(Math.min(Math.max(boxW - LABEL_W - RIGHT_W, 200), 560));
	const TOP = 34;
	const ROW = 30;
	const BAR = 18;

	function axis(s: SortingState) {
		const lo = Math.max(0, Math.min(...s.movies.map((m) => m.a)) - 1);
		const hi = Math.max(...s.movies.map((m) => m.b));
		const span = Math.max(hi - lo, 1);
		const unit = axisW / span;
		const step = [1, 2, 5, 10, 20].find((st) => st * unit >= 20) ?? 25;
		const ticks: number[] = [];
		for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
		const x = (t: number) => LABEL_W + (Math.min(Math.max(t, lo), hi) - lo) * unit;
		return { x, ticks, lo, hi };
	}
	function barMark(s: SortingState, i: number): Mark | undefined {
		if (s.phase === 'done') {
			if (s.verdict[i] === 'taken') return 'done';
			return s.optimal ? 'muted' : 'bad';
		}
		if (i === s.cur && s.phase === 'check') return 'active';
		if (s.verdict[i] === 'taken') return 'done';
		if (s.verdict[i] === 'rejected') return 'bad';
		return undefined;
	}
	function keyValue(s: SortingState, i: number) {
		const m = s.movies[i];
		return s.key === 'end' ? m.b : s.key === 'start' ? m.a : m.b - m.a;
	}
	function rightText(s: SortingState, i: number) {
		if (s.phase === 'input' || s.phase === 'sort') return String(keyValue(s, i));
		if (s.verdict[i] === 'taken') return '✓';
		if (s.verdict[i] === 'rejected') return '✗';
		return '';
	}
	const showLast = (s: SortingState) => s.phase !== 'input' && s.phase !== 'sort';
</script>

{#key playerKey}
<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field">
			<span>{text.key}</span>
			<select bind:value={key}>
				{#each KEYS as k (k)}<option value={k}>{text[k]}</option>{/each}
			</select>
		</label>
		<div class="cpv-field">
			<span>{text.test}</span>
			<div class="cpv-buttons" role="group" aria-label={text.test}>
				<button type="button" aria-pressed={tie === '>='} onclick={() => (tie = '>=')}><code>&gt;=</code></button>
				<button type="button" aria-pressed={tie === '>'} onclick={() => (tie = '>')}><code>&gt;</code></button>
			</div>
		</div>
		<label class="cpv-field">
			<span>{text.preset}</span>
			<select value={preset} onchange={(e) => choosePreset((e.currentTarget as HTMLSelectElement).value as PresetName | 'custom')}>
				{#each PRESET_NAMES as name (name)}<option value={name}>{text.presets[name]}</option>{/each}
				{#if preset === 'custom'}<option value="custom">{text.presets.custom}</option>{/if}
			</select>
		</label>
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input
				type="text"
				bind:value={pairsText}
				aria-invalid={inputError !== ''}
				aria-describedby={inputError !== '' ? `${uid}-error` : undefined}
				onkeydown={(e) => e.key === 'Enter' && applyPairs()}
			/>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={applyPairs}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{text.errors[inputError]}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: SortingState)}
		{@const ax = axis(s)}
		{@const rowsEnd = TOP + s.movies.length * ROW}
		{@const height = rowsEnd + 18}
		<div class="cpv-stack">
			<div class="box cpv-scroll cpv-fit" bind:clientWidth={boxW} use:scrollRegion>
			<svg class="cpv-svg timeline" viewBox="0 0 {LABEL_W + axisW + RIGHT_W} {height}" style={svgFit(LABEL_W + axisW + RIGHT_W, undefined, 736)} role="img" aria-label={s.phase === 'input' ? text.titleInput : text.titleSorted}>
				<text class="cpv-title" x="0" y="12">{s.phase === 'input' ? text.titleInput : text.titleSorted}</text>
				{#each ax.ticks as t (t)}
					<line class="grid" x1={ax.x(t)} x2={ax.x(t)} y1={TOP - 6} y2={rowsEnd} />
					<text class="cpv-sub" x={ax.x(t)} y={TOP - 10} text-anchor="middle">{t}</text>
				{/each}
				{#if s.phase === 'input' || s.phase === 'sort'}
					<text class="cpv-sub" x={LABEL_W + axisW + RIGHT_W - 2} y={TOP - 10} text-anchor="end">{s.key === 'end' ? 'b' : s.key === 'start' ? 'a' : 'b−a'}</text>
				{/if}
				{#each s.movies as m, i (m.name)}
					{@const y = TOP + i * ROW}
					{@const mark = barMark(s, i)}
					<text class="cpv-text label" class:dim={mark === 'muted'} class:cur={mark === 'active'} x="0" y={y + BAR / 2 + 5}>{m.name} [{m.a},{m.b})</text>
					<g data-mark={mark}>
						<rect class="cpv-shape" x={ax.x(m.a)} y={y} width={Math.max(ax.x(m.b) - ax.x(m.a), 2)} height={BAR} rx="4" />
						{#if ax.x(m.b) - ax.x(m.a) >= 14}<text class="cpv-text" x={(ax.x(m.a) + ax.x(m.b)) / 2} y={y + BAR / 2 + 5} text-anchor="middle">{m.name}</text>{/if}
					</g>
					{#if s.optimal?.includes(i)}
						<g data-mark="candidate"><rect class="cpv-shape" x={ax.x(m.a)} y={y + BAR + 3} width={Math.max(ax.x(m.b) - ax.x(m.a), 2)} height="5" rx="2" /></g>
					{/if}
					<text class="cpv-text right" class:ok={s.verdict[i] === 'taken'} class:no={s.verdict[i] === 'rejected'} x={LABEL_W + axisW + RIGHT_W - 2} y={y + BAR / 2 + 5} text-anchor="end">{rightText(s, i)}</text>
				{/each}
				{#if showLast(s)}
					{@const lx = ax.x(s.lastFinish)}
					<line class="cpv-pointer-line" x1={lx} x2={lx} y1={TOP - 4} y2={rowsEnd + 2} stroke-dasharray="4 3" />
					<text class="cpv-pointer" x={lx} y={height - 3} text-anchor={lx > LABEL_W + axisW - 50 ? 'end' : lx < LABEL_W + 50 ? 'start' : 'middle'}>last_finish = {s.lastFinish}</text>
				{/if}
			</svg>
			</div>
			<p class="stats">
				<span>sort: <b>{s.key}</b></span>
				<span>test: <b class:wrong={s.tie === '>'}>start {s.tie} last_finish</b></span>
				<span>answer = <b>{s.answer}</b></span>
				{#if s.best !== null}<span>{text.optimum} = <b class:wrong={s.best !== s.answer}>{s.best}</b></span>{/if}
			</p>
			<Legend
				{lang}
				items={[
					{ mark: 'active', label: text.current },
					{ mark: 'done', label: text.taken },
					{ mark: 'bad', label: text.rejected },
					{ mark: 'candidate', label: text.optimal },
				]}
			/>
		</div>
	{/snippet}
</Player>
{/key}

<style>
	.box {
		max-width: 46rem;
	}
	.timeline,
	.stats {
		font-variant-ligatures: none;
		font-feature-settings: 'liga' 0, 'calt' 0;
	}
	.grid {
		stroke: var(--cp-viz-border);
		stroke-width: 1;
	}
	.label {
		font-size: 12px;
		font-weight: 500;
	}
	.label.cur {
		font-weight: 700;
	}
	.dim {
		opacity: var(--cp-mark-muted-opacity);
	}
	.right {
		font-size: 12px;
	}
	.right.ok {
		fill: var(--cp-mark-done-ink);
	}
	.right.no {
		fill: var(--cp-mark-bad-ink);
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
	.stats b {
		color: var(--sl-color-white);
	}
	.stats b.wrong {
		color: var(--cp-mark-bad-ink);
	}
</style>
