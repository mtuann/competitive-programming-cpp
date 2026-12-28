<script lang="ts">
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import Matrix from '../kit/Matrix.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Mark } from '../kit/marks';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/math/gaussian-elimination-mod-prime.cpp?raw';
	import { EXAMPLE_MOD, EXAMPLE_ROWS, MODS, extractCode, gaussCellMarks, gaussRowMarks, formatMatrix, gauss, messages, parseMatrix, randomMatrix, varNames, type GaussState } from './gaussian';
	import { decodeText, shareUrl } from '../kit/stepper/hash';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const text = $derived(
		lang === 'vi'
			? {
					hint: 'hệ số rồi vế phải, các hàng cách nhau bởi “;”, tối đa 5×6',
					mod: 'Modulo (số nguyên tố)',
					matrix: 'Ma trận mở rộng [A | b]',
					equations: 'Đọc thành phương trình',
					where: 'where: hàng trụ của mỗi cột',
					answer: 'Nghiệm x',
					legend: { active: 'đang xét / đang thay đổi', visited: 'hàng trụ dùng để khử', done: 'phần tử trụ đã chốt / nghiệm', bad: 'số 0 bị bỏ qua / mâu thuẫn' },
				}
			: {
					hint: 'coefficients then right side, rows split by “;”, up to 5×6',
					mod: 'Modulus (a prime)',
					matrix: 'Augmented matrix [A | b]',
					equations: 'Read as equations',
					where: 'where: pivot row of each column',
					answer: 'Solution x',
					legend: { active: 'current / changing', visited: 'pivot row used to eliminate', done: 'settled pivot / answer', bad: 'zero skipped / contradiction' },
				},
	);
	const code = extractCode(template);
	const HASH_KEY = '#gauss=';

	let rows = $state(EXAMPLE_ROWS.map((r) => [...r]));
	let mod = $state(EXAMPLE_MOD);
	let rowsText = $state(formatMatrix(EXAMPLE_ROWS));
	const ERROR: Record<Lang, string> = {
		en: 'Every row needs the same count of integers (2 to 6 per row, from −999 to 999), rows split by “;”, up to 5 rows. Example: 2 1 5; 1 3 6.',
		vi: 'Mỗi hàng phải có cùng số lượng số nguyên (2 đến 6 số, từ −999 đến 999), các hàng cách nhau bởi “;”, tối đa 5 hàng. Ví dụ: 2 1 5; 1 3 6.',
	};
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const steps = $derived(collect(gauss(rows, mod, code)));
	const m = $derived(rows[0].length - 1);
	const V = $derived(varNames(m));

	function apply() {
		const parsed = parseMatrix(rowsText);
		if (!parsed) {
			inputError = true;
			return;
		}
		inputError = false;
		rows = parsed;
	}
	function randomize() {
		rows = randomMatrix(mod);
		rowsText = formatMatrix(rows);
		inputError = false;
	}
	function example() {
		rows = EXAMPLE_ROWS.map((r) => [...r]);
		mod = EXAMPLE_MOD;
		rowsText = formatMatrix(rows);
		inputError = false;
	}
	function encode(index: number) {
		return `${HASH_KEY}${mod}~${rows.map((r) => r.join('.')).join('_')}~${index}`;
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
		const [modPart, rowPart, stepPart] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		const p = Number(modPart);
		const parsed = parseMatrix((rowPart ?? '').replaceAll('_', ';').replaceAll('.', ' '));
		if (!MODS.includes(p) || !parsed) return;
		mod = p;
		rows = parsed;
		rowsText = formatMatrix(parsed);
		startIndex = Math.max(0, Math.floor(Number(stepPart) || 0));
	});

	const cellMarks = (s: GaussState) => gaussCellMarks(s);
	const rowMarks = (s: GaussState) => gaussRowMarks(s);
	/** One row as an equation, e.g. "x + 6y ≡ 5". */
	function equation(r: number[]): string {
		const terms = r
			.slice(0, m)
			.map((c, j) => (c === 0 ? '' : `${c === 1 ? '' : c}${V[j]}`))
			.filter(Boolean);
		return `${terms.length ? terms.join(' + ') : '0'} ≡ ${r[m]}`;
	}
</script>

<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field narrow">
			<span>{text.mod}</span>
			<select bind:value={mod}>
				{#each MODS as p (p)}<option value={p}>{p}</option>{/each}
			</select>
		</label>
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input type="text" bind:value={rowsText} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{ERROR[lang]}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: GaussState)}
		{@const rm = rowMarks(s)}
		<div class="cpv-stack">
			<div class="cpv-row">
				<div class="matrix">
					<Matrix
						title={text.matrix}
						rows={s.a}
						rowHeaders={s.a.map((_, i) => `R${i + 1}`)}
						colHeaders={[...V, 'b']}
						separatorBefore={m}
						marks={cellMarks(s)}
						rowMarks={rm}
						cellWidth={50}
						cellHeight={40}
					/>
				</div>
				<div class="equations">
					<span class="label">{text.equations} (mod {mod})</span>
					<ol>
						{#each s.a as r, i (i)}
							<li data-mark={rm[i]}><span class="rname">R{i + 1}</span><code>{equation(r)}</code></li>
						{/each}
					</ol>
				</div>
			</div>
			<div class="cpv-row">
				<div class="strip">
					<ArrayStrip
						title={text.where}
						values={s.where.map((r) => (r < 0 ? '–' : `R${r + 1}`))}
						subs={V}
						indexBase={null}
						marks={Object.fromEntries(s.where.map((r, c) => [c, r >= 0 ? 'done' : s.col === c && s.kind === 'noPivot' ? 'bad' : undefined]))}
						cellWidth={44}
					/>
				</div>
				{#if s.x}
					<div class="strip">
						<ArrayStrip title={text.answer} values={s.x} subs={V} indexBase={null} marks={Object.fromEntries(s.x.map((_, c) => [c, 'done']))} cellWidth={44} />
					</div>
				{/if}
			</div>
			<Legend
				{lang}
				items={[
					{ mark: 'active', label: text.legend.active },
					{ mark: 'visited', label: text.legend.visited },
					{ mark: 'done', label: text.legend.done },
					{ mark: 'bad', label: text.legend.bad },
				]}
			/>
		</div>
	{/snippet}
</Player>

<style>
	.matrix {
		flex: 0 1 auto;
		min-width: 0;
		max-width: 100%;
	}
	.equations {
		flex: 1 1 11rem;
		min-width: 0;
	}
	.label {
		display: block;
		font-size: 11px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--sl-color-gray-2);
	}
	.equations ol {
		list-style: none;
		margin: 0.35rem 0 0;
		padding: 0;
		display: grid;
		gap: 0.3rem;
	}
	.equations li {
		margin: 0;
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
		padding: 0.15rem 0.5rem;
		border-left: 3px solid transparent;
		border-radius: 0 0.3rem 0.3rem 0;
		transition: background 0.25s ease, border-color 0.25s ease;
	}
	.equations li[data-mark='active'] {
		border-left-color: var(--cp-viz-active);
		background: color-mix(in srgb, var(--cp-viz-active) 14%, transparent);
	}
	.equations li[data-mark='visited'] {
		border-left-color: var(--cp-viz-visited);
		background: color-mix(in srgb, var(--cp-viz-visited) 14%, transparent);
	}
	.equations li[data-mark='bad'] {
		border-left-color: var(--cp-mark-bad);
		background: color-mix(in srgb, var(--cp-mark-bad) 14%, transparent);
	}
	.rname {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
		min-width: 1.6rem;
	}
	.equations code {
		background: none;
		padding: 0;
		font-size: var(--sl-text-sm);
		white-space: nowrap;
	}
	.strip {
		flex: 0 1 auto;
		min-width: min(100%, 15rem);
		max-width: 100%;
	}
</style>
