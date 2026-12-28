<script lang="ts">
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/foundations/prefix-sum-1d.cpp?raw';
	import { shareUrl } from '../kit/stepper/hash';
	import {
		errorText,
		EXAMPLE_A,
		EXAMPLE_QUERIES,
		extractStruct,
		formatQueries,
		MAX_N,
		messages,
		parseInput,
		prefixSum,
		type InputError,
		type PrefixInput,
		type PrefixState,
	} from './prefix-sums';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					array: `Mảng a[1..n] (1–${MAX_N} số)`,
					queries: 'Truy vấn "l r" (từ 1, lấy cả hai đầu), cách nhau bởi ;',
					queue: 'Các truy vấn',
					pref: 'pref[0..n]',
					current: 'đang xử lý',
					read: 'đã cộng vào pref / đã tính',
					notYet: 'chưa tới',
					inR: 'nằm trong pref[r]',
					inL: 'nằm trong pref[l − 1] (bị trừ)',
					answer: 'phần còn lại: đáp án',
					answered: 'đã trả lời',
					waiting: 'đang chờ',
				}
			: {
					array: `Array a[1..n] (1–${MAX_N} numbers)`,
					queries: 'Queries "l r" (1-based, inclusive), separated by ;',
					queue: 'Queries',
					pref: 'pref[0..n]',
					current: 'processed now',
					read: 'already added / computed',
					notYet: 'not yet',
					inR: 'inside pref[r]',
					inL: 'inside pref[l − 1] (subtracted)',
					answer: 'what is left: the answer',
					answered: 'answered',
					waiting: 'waiting',
				},
	);
	const code = extractStruct(template);
	const HASH_KEY = '#prefix-sums=';

	const exampleInput = (): PrefixInput => {
		const r = parseInput(EXAMPLE_A.join(' '), EXAMPLE_QUERIES);
		if (!r.ok) throw new Error('bad example');
		return r.input;
	};

	let input = $state<PrefixInput>(exampleInput());
	let arrayText = $state(EXAMPLE_A.join(' '));
	let queriesText = $state(EXAMPLE_QUERIES);
	let error = $state<InputError | null>(null);
	let errorN = $state(EXAMPLE_A.length);
	let startIndex = $state(0);
	let playerKey = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const steps = $derived(collect(prefixSum(input, code)));

	function apply() {
		const r = parseInput(arrayText, queriesText);
		if (r.ok) {
			input = r.input;
			error = null;
		} else {
			error = r.error;
			errorN = arrayText.split(/[\s,]+/).filter(Boolean).length;
		}
	}
	function setFields(inp: PrefixInput) {
		arrayText = inp.a.join(' ');
		queriesText = formatQueries(inp.queries);
		input = inp;
		error = null;
	}
	function randomize() {
		const rand = (m: number) => Math.floor(Math.random() * m);
		const n = 5 + rand(5);
		const a = Array.from({ length: n }, () => rand(19) - (Math.random() < 0.3 ? 9 : 0));
		const queries = Array.from({ length: 2 + rand(2) }, () => {
			const l = 1 + rand(n);
			return { l, r: l + rand(n - l + 1) };
		});
		setFields({ a, queries });
	}

	function encode(index: number) {
		return `${HASH_KEY}${input.a.join('.')}~${encodeURIComponent(formatQueries(input.queries))}~${index}`;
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
		const [aPart, qPart, stepPart] = location.hash.slice(HASH_KEY.length).split('~');
		let q = '';
		try {
			q = decodeURIComponent(qPart ?? '');
		} catch {
			return;
		}
		const r = parseInput((aPart ?? '').replace(/\./g, ' '), q);
		if (!r.ok) return;
		setFields(r.input);
		startIndex = Math.max(0, Math.trunc(Number(stepPart)) || 0);
		playerKey += 1;
	});

	const inQuery = (s: PrefixState) => s.phase === 'read-r' || s.phase === 'answer';

	/** Strip cell p of `a` is a[p + 1] (the strip starts at index 1). */
	function aMarks(s: PrefixState): Record<number, Mark | undefined> {
		const out: Record<number, Mark | undefined> = {};
		const n = s.a.length;
		if (s.phase === 'build') {
			for (let p = 0; p < n; p++) out[p] = p + 1 < s.i ? 'visited' : p + 1 === s.i ? 'active' : 'muted';
		} else if (inQuery(s)) {
			const { l, r } = s.queries[s.k];
			for (let p = 0; p < n; p++) {
				const i = p + 1;
				if (i < l) out[p] = s.phase === 'answer' ? 'muted' : 'bad';
				else if (i <= r) out[p] = s.phase === 'answer' ? 'done' : 'visited';
				else out[p] = 'muted';
			}
		}
		return out;
	}
	function aBracket(s: PrefixState): [number, number] | null {
		if (!inQuery(s)) return null;
		const { l, r } = s.queries[s.k];
		if (s.phase === 'read-r') return r >= 1 ? [0, r - 1] : null;
		return l <= r ? [l - 1, r - 1] : null;
	}
	function aBracketLabel(s: PrefixState): string {
		if (!inQuery(s)) return '';
		const { l, r } = s.queries[s.k];
		if (s.phase === 'read-r') return `pref[${r}] = ${s.pref[r]}`;
		return `sum(${l}, ${r}) = ${s.answers[s.k]}`;
	}
	function prefMarks(s: PrefixState): Record<number, Mark | undefined> {
		const out: Record<number, Mark | undefined> = {};
		const n = s.a.length;
		for (let k = 0; k <= n; k++) {
			if (s.phase === 'init') out[k] = k === 0 ? 'active' : 'muted';
			else if (s.phase === 'build') out[k] = k < s.i ? 'visited' : k === s.i ? 'active' : 'muted';
			else if (s.phase === 'done') out[k] = 'done';
		}
		if (inQuery(s)) {
			const { l, r } = s.queries[s.k];
			out[r] = 'visited';
			if (l !== r + 1) out[l - 1] = 'bad';
			else out[r] = 'active';
		}
		return out;
	}
	function prefPointers(s: PrefixState) {
		if (s.phase === 'build') {
			const before = s.pref[s.i - 1] as number;
			const ai = s.a[s.i - 1];
			return [{ at: s.i, label: `${before} ${ai < 0 ? '−' : '+'} ${Math.abs(ai)} = ${s.pref[s.i]}` }];
		}
		if (inQuery(s)) {
			const { l, r } = s.queries[s.k];
			return l === r + 1 ? [{ at: r, label: 'r = l − 1' }] : [{ at: l - 1, label: 'l − 1' }, { at: r, label: 'r' }];
		}
		return [];
	}
	/** One cell width for both strips, so a[i] sits exactly above pref[i]. */
	const cellW = (s: PrefixState) => Math.max(40, 14 + 9 * Math.max(1, ...[...s.a, ...s.pref].map((v) => String(v ?? '?').length)));
	function queueMarks(s: PrefixState): Record<number, Mark | undefined> {
		const out: Record<number, Mark | undefined> = {};
		s.queries.forEach((_, k) => {
			if (s.answers[k] !== null && k !== s.k) out[k] = 'done';
			else if (k === s.k) out[k] = 'active';
			else out[k] = 'candidate';
		});
		return out;
	}
	function legend(s: PrefixState) {
		if (inQuery(s)) {
			const items: { mark: Mark; label: string }[] =
				s.phase === 'read-r'
					? [
							{ mark: 'visited', label: text.inR },
							{ mark: 'bad', label: text.inL },
						]
					: [{ mark: 'done', label: text.answer }];
			if (s.queries.length > 1) items.push({ mark: 'candidate', label: text.waiting });
			items.push({ mark: 'muted', label: text.notYet });
			return items;
		}
		return [
			{ mark: 'visited' as Mark, label: text.read },
			{ mark: 'active' as Mark, label: text.current },
			{ mark: 'muted' as Mark, label: text.notYet },
		];
	}
</script>

{#key playerKey}
	<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
		{#snippet controls()}
			<label class="cpv-field grow">
				<span>{text.array}</span>
				<input type="text" bind:value={arrayText} aria-invalid={error?.code === 'n' || error?.code === 'value'} aria-describedby={(error?.code === 'n' || error?.code === 'value') ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
			</label>
			<label class="cpv-field grow">
				<span>{text.queries}</span>
				<input
					type="text"
					bind:value={queriesText}
					aria-invalid={error !== null && ['syntax', 'range', 'count'].includes(error.code)}
					aria-describedby={(error !== null && ['syntax', 'range', 'count'].includes(error.code)) ? `${uid}-error` : undefined}
					onkeydown={(e) => e.key === 'Enter' && apply()}
				/>
			</label>
			<div class="cpv-buttons">
				<button type="button" onclick={apply}>{labels.apply}</button>
				<button type="button" onclick={randomize}>{labels.random}</button>
				<button type="button" onclick={() => setFields(exampleInput())}>{labels.example}</button>
				<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
			</div>
			{#if error}<FieldError id={`${uid}-error`}>{errorText(lang, error, errorN)}</FieldError>{/if}
		{/snippet}

		{#snippet visual(s: PrefixState)}
			<div class="cpv-stack">
				{#if s.queries.length}
					<ArrayStrip title={text.queue} values={s.queries.map((q, k) => (s.answers[k] === null ? `${q.l} ${q.r}` : `${q.l} ${q.r} → ${s.answers[k]}`))} marks={queueMarks(s)} indexBase={1} />
				{/if}
				<ArrayStrip title="a" values={s.a} indexBase={1} offset={1} cellWidth={cellW(s)} marks={aMarks(s)} bracket={aBracket(s)} bracketLabel={aBracketLabel(s)} />
				<ArrayStrip title={text.pref} values={s.pref.map((v) => v ?? '?')} cellWidth={cellW(s)} marks={prefMarks(s)} pointers={prefPointers(s)} />
				<Legend {lang} items={legend(s)} />
			</div>
		{/snippet}
	</Player>
{/key}
