<script lang="ts">
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/foundations/difference-array.cpp?raw';
	import { shareUrl } from '../kit/stepper/hash';
	import {
		brokenCells,
		bruteForce,
		differenceArray,
		errorText,
		EXAMPLE_N,
		EXAMPLE_UPDATES,
		extractStruct,
		formatUpdates,
		MAX_N,
		messages,
		parseInput,
		type DiffInput,
		type DiffState,
		type InputError,
	} from './difference-arrays';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					n: 'n',
					start: 'Mảng ban đầu (để trống = toàn 0)',
					updates: 'Cập nhật "l r x" (từ 1, lấy cả hai đầu), cách nhau bởi ;',
					queue: 'Các cập nhật',
					diff: 'diff[1..n+1] (số nhỏ: cur[i] − cur[i−1])',
					diffBuild: 'diff[1..n+1]',
					cur: 'cur: mảng hiện tại nếu cập nhật kiểu vét cạn',
					built: 'a = build(): tổng tiền tố của diff',
					brute: 'vét cạn',
					applied: 'cập nhật đã đánh dấu',
					filled: 'ô diff đã điền',
					current: 'đang ghi / đang xét',
					waiting: 'cập nhật đang chờ',
					broken: 'diff ≠ cur[i] − cur[i−1]',
					spare: 'ô dự phòng diff[n+1]',
					range: 'đoạn [l, r] được cộng x',
					read: 'diff đã đọc',
					final: 'a[i] đã chốt',
					notRead: 'không đọc / chưa tới',
					match: 'khớp với vét cạn',
				}
			: {
					n: 'n',
					start: 'Start array (empty = all zeros)',
					updates: 'Updates "l r x" (1-based, inclusive), separated by ;',
					queue: 'Updates',
					diff: 'diff[1..n+1] (small: cur[i] − cur[i−1])',
					diffBuild: 'diff[1..n+1]',
					cur: 'cur: the array if we updated by brute force',
					built: 'a = build(): prefix sums of diff',
					brute: 'brute force',
					applied: 'update already marked',
					filled: 'diff cell already filled',
					current: 'written / read now',
					waiting: 'update still waiting',
					broken: 'diff ≠ cur[i] − cur[i−1]',
					spare: 'spare cell diff[n+1]',
					range: 'range [l, r] gets +x',
					read: 'diff already read',
					final: 'a[i] is final',
					notRead: 'never read / not yet',
					match: 'matches the brute force',
				},
	);
	const code = extractStruct(template);
	const HASH_KEY = '#difference-arrays=';

	const exampleInput = (): DiffInput => {
		const r = parseInput(String(EXAMPLE_N), '', EXAMPLE_UPDATES);
		if (!r.ok) throw new Error('bad example');
		return r.input;
	};

	let input = $state<DiffInput>(exampleInput());
	let nText = $state(String(EXAMPLE_N));
	let startText = $state('');
	let updatesText = $state(EXAMPLE_UPDATES);
	let error = $state<InputError | null>(null);
	let errorN = $state(EXAMPLE_N);
	let startIndex = $state(0);
	let playerKey = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const steps = $derived(collect(differenceArray(input, code)));

	function apply() {
		const r = parseInput(nText, startText, updatesText);
		if (r.ok) {
			input = r.input;
			error = null;
		} else {
			error = r.error;
			errorN = Number(nText) || 0;
		}
	}
	function setFields(inp: DiffInput) {
		nText = String(inp.n);
		startText = inp.fromArray ? inp.start.join(', ') : '';
		updatesText = formatUpdates(inp.updates);
		input = inp;
		error = null;
	}
	function randomize() {
		const rand = (m: number) => Math.floor(Math.random() * m);
		const n = 5 + rand(6);
		const start = Math.random() < 0.3 ? Array.from({ length: n }, () => rand(7)) : Array<number>(n).fill(0);
		const updates = Array.from({ length: 2 + rand(3) }, () => {
			const l = 1 + rand(n);
			const r = l + rand(n - l + 1);
			let x = rand(15) - 5;
			if (x === 0) x = 3;
			return { l, r, x };
		});
		setFields({ n, start, fromArray: start.some((v) => v !== 0), updates });
	}
	function example() {
		setFields(exampleInput());
	}

	function encode(index: number) {
		const start = input.fromArray ? input.start.join('.') : '';
		return `${HASH_KEY}${input.n}~${start}~${encodeURIComponent(formatUpdates(input.updates))}~${index}`;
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
		const [nPart, startPart, updPart, stepPart] = location.hash.slice(HASH_KEY.length).split('~');
		let upd = '';
		try {
			upd = decodeURIComponent(updPart ?? '');
		} catch {
			return;
		}
		const r = parseInput(nPart ?? '', (startPart ?? '').replace(/\./g, ' '), upd);
		if (!r.ok) return;
		setFields(r.input);
		startIndex = Math.max(0, Math.trunc(Number(stepPart)) || 0);
		playerKey += 1;
	});

	const isUpdatePhase = (s: DiffState) => s.phase === 'init' || s.phase === 'start' || s.phase === 'mark-l' || s.phase === 'mark-r';

	function queueMarks(s: DiffState): Record<number, Mark | undefined> {
		const out: Record<number, Mark | undefined> = {};
		s.updates.forEach((_, k) => {
			if (!isUpdatePhase(s) || k < s.k) out[k] = 'visited';
			else if (k === s.k) out[k] = 'active';
			else out[k] = 'candidate';
		});
		return out;
	}
	function diffMarks(s: DiffState): Record<number, Mark | undefined> {
		const out: Record<number, Mark | undefined> = { [s.n]: 'muted' };
		if (s.phase === 'start') for (let i = 0; i < s.touched; i++) out[i] = 'visited';
		if (isUpdatePhase(s)) {
			// While the constructor is still filling diff, unfilled cells are not "broken", just not written yet.
			if (s.touched >= 0) out[s.touched] = 'active';
			// Red wins over amber: for an empty range the written cell itself is the one that is wrong for a moment.
			if (s.phase === 'mark-l' || s.phase === 'mark-r') for (const i of brokenCells(s.diff, s.cur)) out[i] = 'bad';
		} else if (s.phase === 'build') {
			for (let i = 0; i < s.i; i++) out[i] = 'visited';
			out[s.i] = 'active';
		} else if (s.phase === 'check') {
			for (let i = 0; i < s.n; i++) out[i] = 'visited';
		}
		return out;
	}
	function diffSubs(s: DiffState) {
		if (!isUpdatePhase(s)) return undefined;
		return s.diff.map((_, i) => (i < s.n ? s.cur[i] - (i > 0 ? s.cur[i - 1] : 0) : undefined));
	}
	function diffPointers(s: DiffState) {
		if (s.phase === 'mark-l' || s.phase === 'mark-r') {
			const u = s.updates[s.k];
			// positions: diff[l] is at l - 1, diff[r + 1] at r
			return u.l === u.r + 1 ? [{ at: u.l - 1, label: 'l = r+1' }] : [{ at: u.l - 1, label: 'l' }, { at: u.r, label: 'r+1' }];
		}
		if (s.phase === 'start' || s.phase === 'build') return [{ at: s.phase === 'start' ? s.touched : s.i, label: 'i' }];
		return [];
	}
	function curMarks(s: DiffState): Record<number, Mark | undefined> {
		const out: Record<number, Mark | undefined> = {};
		if (s.phase === 'mark-l' || s.phase === 'mark-r') {
			const u = s.updates[s.k];
			for (let i = u.l; i <= u.r; i++) out[i - 1] = 'range';
		}
		return out;
	}
	function curBracket(s: DiffState): [number, number] | null {
		if (s.phase !== 'mark-l' && s.phase !== 'mark-r') return null;
		const u = s.updates[s.k];
		return u.l <= u.r ? [u.l - 1, u.r - 1] : null;
	}
	function builtMarks(s: DiffState, brute: number[]): Record<number, Mark | undefined> {
		const out: Record<number, Mark | undefined> = {};
		for (let i = 0; i < s.n; i++) {
			if (s.phase === 'check') out[i] = s.built[i] === brute[i] ? 'done' : 'bad';
			else if (i < s.i) out[i] = 'done';
			else if (i === s.i) out[i] = 'active';
			else out[i] = 'muted';
		}
		return out;
	}
	function builtPointers(s: DiffState) {
		if (s.phase !== 'build') return [];
		const before = s.running - s.diff[s.i];
		const d = s.diff[s.i];
		return [{ at: s.i, label: `${before} ${d < 0 ? '−' : '+'} ${Math.abs(d)} = ${s.running}` }];
	}
	function legend(s: DiffState) {
		if (isUpdatePhase(s)) {
			const items: { mark: Mark; label: string }[] = [{ mark: 'active', label: text.current }];
			if (s.phase === 'start') items.push({ mark: 'visited', label: text.filled });
			else if (s.updates.length && s.k > 0) items.push({ mark: 'visited', label: text.applied });
			if (s.updates.length && s.k < s.updates.length - 1) items.push({ mark: 'candidate', label: text.waiting });
			if ((s.phase === 'mark-l' || s.phase === 'mark-r') && s.updates[s.k].l <= s.updates[s.k].r) items.push({ mark: 'range', label: text.range });
			if ((s.phase === 'mark-l' || s.phase === 'mark-r') && brokenCells(s.diff, s.cur).length) items.push({ mark: 'bad', label: text.broken });
			items.push({ mark: 'muted', label: text.spare });
			return items;
		}
		if (s.phase === 'check') return [{ mark: 'done' as Mark, label: text.match }, { mark: 'muted' as Mark, label: text.spare }];
		return [
			{ mark: 'visited' as Mark, label: text.read },
			{ mark: 'active' as Mark, label: text.current },
			{ mark: 'done' as Mark, label: text.final },
			{ mark: 'muted' as Mark, label: text.notRead },
		];
	}
	const fmtUpdate = (u: { l: number; r: number; x: number }) => `${u.x >= 0 ? '+' : ''}${u.x} [${u.l},${u.r}]`;
</script>

{#key playerKey}
<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field narrow">
			<span>{text.n} (1–{MAX_N})</span>
			<input type="text" inputmode="numeric" bind:value={nText} aria-invalid={error?.code === 'n'} aria-describedby={(error?.code === 'n') ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field">
			<span>{text.start}</span>
			<input
				type="text"
				bind:value={startText}
				aria-invalid={error?.code === 'start' || error?.code === 'value'}
				aria-describedby={(error?.code === 'start' || error?.code === 'value') ? `${uid}-error` : undefined}
				onkeydown={(e) => e.key === 'Enter' && apply()}
			/>
		</label>
		<label class="cpv-field grow">
			<span>{text.updates}</span>
			<input
				type="text"
				bind:value={updatesText}
				aria-invalid={error !== null && ['syntax', 'range', 'x', 'count'].includes(error.code)}
				aria-describedby={(error !== null && ['syntax', 'range', 'x', 'count'].includes(error.code)) ? `${uid}-error` : undefined}
				onkeydown={(e) => e.key === 'Enter' && apply()}
			/>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{errorText(lang, error, errorN)}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: DiffState)}
		{@const brute = bruteForce(input.start, s.updates)}
		<div class="cpv-stack">
			{#if s.updates.length}
				<ArrayStrip title={text.queue} values={s.updates.map(fmtUpdate)} marks={queueMarks(s)} indexBase={1} />
			{/if}
			<ArrayStrip
				indexBase={1}
				title={isUpdatePhase(s) ? text.diff : text.diffBuild}
				values={s.diff}
				marks={diffMarks(s)}
				subs={diffSubs(s)}
				pointers={diffPointers(s)}
			/>
			{#if isUpdatePhase(s)}
				<ArrayStrip
					indexBase={1}
					title={text.cur}
					values={s.cur}
					marks={curMarks(s)}
					bracket={curBracket(s)}
					bracketLabel={s.k >= 0 ? `${s.updates[s.k].x >= 0 ? '+' : ''}${s.updates[s.k].x}` : ''}
				/>
			{:else}
				<ArrayStrip indexBase={1} title={text.built} values={s.built.map((v) => v ?? '?')} marks={builtMarks(s, brute)} pointers={builtPointers(s)} />
				{#if s.phase === 'check'}
					<ArrayStrip indexBase={1} title={text.brute} values={brute} marks={Object.fromEntries(brute.map((_, i) => [i, 'done' as Mark]))} />
				{/if}
			{/if}
			<p class="stats">
				<span>n = <b>{s.n}</b></span>
				<span>q = <b>{s.updates.length}</b></span>
				{#if !isUpdatePhase(s)}<span>running = <b>{s.running}</b></span>{/if}
			</p>
			<Legend {lang} items={legend(s)} />
		</div>
	{/snippet}
</Player>
{/key}

<style>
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
</style>
