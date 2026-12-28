<script lang="ts">
	/** Broken profile visualizer: runs count_domino_tilings of templates/dp/broken-profile-domino-tiling.cpp cell by cell. */
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/dp/broken-profile-domino-tiling.cpp?raw';
	import { brokenProfile, EXAMPLE_COLS, EXAMPLE_ROWS, extractCode, MAX_LARGE, MAX_SMALL, messages, type ProfileState } from './broken-profile';
	import { legend } from './figures';
	import ProfileView from './ProfileView.svelte';
	import { decodeText, shareUrl } from '../kit/stepper/hash';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: { rows: 'Rows', cols: 'Columns', limit: `the shorter side ≤ ${MAX_SMALL}, the longer ≤ ${MAX_LARGE}`, result: 'Tilings' },
		vi: { rows: 'Số hàng', cols: 'Số cột', limit: `cạnh ngắn ≤ ${MAX_SMALL}, cạnh dài ≤ ${MAX_LARGE}`, result: 'Số cách lát' },
	};
	const text = $derived(T[lang]);
	const code = extractCode(template);
	const HASH_KEY = '#broken-profile=';

	const okSize = (r: number, c: number) =>
		Number.isInteger(r) && Number.isInteger(c) && r >= 1 && c >= 1 && Math.min(r, c) <= MAX_SMALL && Math.max(r, c) <= MAX_LARGE;

	let rows = $state(EXAMPLE_ROWS);
	let cols = $state(EXAMPLE_COLS);
	let rowsIn = $state(EXAMPLE_ROWS);
	let colsIn = $state(EXAMPLE_COLS);
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;

	const steps = $derived(collect(brokenProfile(rows, cols, code)));

	function apply() {
		const r = Number(rowsIn);
		const c = Number(colsIn);
		if (!okSize(r, c)) {
			inputError = true;
			return;
		}
		inputError = false;
		rows = r;
		cols = c;
	}
	function randomize() {
		const small = 1 + Math.floor(Math.random() * MAX_SMALL);
		const large = Math.max(small, 2 + Math.floor(Math.random() * (MAX_LARGE - 1)));
		const [r, c] = Math.random() < 0.7 ? [small, large] : [large, small];
		rows = rowsIn = r;
		cols = colsIn = c;
		inputError = false;
	}
	function example() {
		rows = rowsIn = EXAMPLE_ROWS;
		cols = colsIn = EXAMPLE_COLS;
		inputError = false;
	}
	async function share(): Promise<boolean> {
		const url = shareUrl(`${HASH_KEY}${rows}x${cols}~${currentIndex}`);
		history.replaceState(null, '', url);
		try {
			await navigator.clipboard.writeText(url);
			return true;
		} catch {
			return false;
		}
	}
	onMount(() => {
		if (!location.hash.startsWith(HASH_KEY)) return;
		const [size, stepPart] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		const [r, c] = (size ?? '').split('x').map(Number);
		if (okSize(r, c)) {
			rows = rowsIn = r;
			cols = colsIn = c;
		}
		startIndex = Number(stepPart) || 0;
	});
</script>

<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)} onshare={share}>
	{#snippet controls()}
		<label class="cpv-field narrow">
			<span>{text.rows}</span>
			<input type="number" min="1" max={MAX_LARGE} bind:value={rowsIn} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field narrow">
			<span>{text.cols}</span>
			<input type="number" min="1" max={MAX_LARGE} bind:value={colsIn} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{labels.invalidInput}: {text.limit}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: ProfileState)}
		<div class="cpv-stack">
			<div class="cpv-row">
				<ProfileView state={s} {lang} />
				{#if s.result !== null}
					<div class="answer" role="status">
						<span>{text.result}</span>
						<strong>{s.result}</strong>
					</div>
				{/if}
			</div>
			<Legend {lang} items={legend(lang)} />
		</div>
	{/snippet}
</Player>

<style>
	.answer {
		display: grid;
		align-content: center;
		justify-items: start;
		gap: 0.1rem;
		padding: 0.5rem 0.9rem;
		border-radius: var(--cp-radius);
		background: var(--cp-mark-done);
		color: var(--cp-mark-done-text);
		align-self: center;
	}
	.answer span {
		font-size: var(--sl-text-xs);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.answer strong {
		font-size: 1.5rem;
		font-family: var(--sl-font-mono);
		line-height: 1.1;
	}
</style>
