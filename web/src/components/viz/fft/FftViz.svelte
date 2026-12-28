<script lang="ts">
	import { scrollRegion } from '../kit/scroll-region';
	import { svgFit } from '../kit/fit';
	import '../kit/kit.css';
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/math/ntt.cpp?raw';
	import { EXAMPLE_A, EXAMPLE_B, MOD, ROOT, bitReverse, extractCode, log2, messages, modPow, parseList, poly, run, validPair, type Butterfly, type FftState, type Stage } from './fft';
	import { decodeText, shareUrl } from '../kit/stepper/hash';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const ui = {
		en: {
			a: 'a (coefficients of A)',
			b: 'b (coefficients of B)',
			hint: 'non-negative integers ≤ 20, up to 5',
			stages: { pad: 'Pad', 'ntt-a': 'NTT(a)', 'ntt-b': 'NTT(b)', mul: 'Multiply pointwise', intt: 'Inverse NTT', done: 'Result' } as Record<Stage, string>,
			note: `Numbers are kept small with MOD = ${MOD}, g = ${ROOT}. The template uses 998244353 and g = 3; the code is the same.`,
			input: 'input',
			bitrev: 'bit-reversed',
			after: 'len',
			diagramA: 'Butterfly diagram: NTT(a)',
			diagramB: 'Butterfly diagram: NTT(b)',
			diagramInv: 'Butterfly diagram: inverse NTT(ĉ)',
			padded: 'zero padding',
			legActive: 'butterfly / swap now',
			legPending: 'not computed yet',
			legDone: 'finished transform',
			legVisited: 'input of this butterfly',
			legMulIn: 'â[i], b̂[i]',
			legMulOut: 'ĉ[i] = â[i] · b̂[i] mod 97',
			legMulDone: 'already multiplied',
			product: 'Product',
			A: 'â = values of A at the points',
			B: 'b̂ = values of B at the points',
			C: 'ĉ = â · b̂ (values of C)',
			c: 'c = coefficients of C = A · B',
			scaled: '× n⁻¹',
		},
		vi: {
			a: 'a (hệ số của A)',
			b: 'b (hệ số của B)',
			hint: 'số nguyên không âm ≤ 20, tối đa 5 số',
			stages: { pad: 'Đệm số 0', 'ntt-a': 'NTT(a)', 'ntt-b': 'NTT(b)', mul: 'Nhân từng điểm', intt: 'NTT ngược', done: 'Kết quả' } as Record<Stage, string>,
			note: `Để số nhỏ, ở đây dùng MOD = ${MOD}, g = ${ROOT}. Template dùng 998244353 và g = 3; code giống hệt.`,
			input: 'đầu vào',
			bitrev: 'đảo bit',
			after: 'len',
			diagramA: 'Sơ đồ phép bướm: NTT(a)',
			diagramB: 'Sơ đồ phép bướm: NTT(b)',
			diagramInv: 'Sơ đồ phép bướm: NTT ngược (ĉ)',
			padded: 'số 0 đệm thêm',
			legActive: 'phép bướm / đổi chỗ đang làm',
			legPending: 'chưa tính',
			legDone: 'biến đổi xong',
			legVisited: 'đầu vào của phép bướm',
			legMulIn: 'â[i], b̂[i]',
			legMulOut: 'ĉ[i] = â[i] · b̂[i] mod 97',
			legMulDone: 'đã nhân xong',
			product: 'Tích',
			A: 'â = giá trị của A tại các điểm',
			B: 'b̂ = giá trị của B tại các điểm',
			C: 'ĉ = â · b̂ (giá trị của C)',
			c: 'c = hệ số của C = A · B',
			scaled: '× n⁻¹',
		},
	};
	const text = $derived(ui[lang]);
	const code = extractCode(template);
	const HASH_KEY = '#fft=';
	const STAGES: Stage[] = ['pad', 'ntt-a', 'ntt-b', 'mul', 'intt', 'done'];

	let a = $state([...EXAMPLE_A]);
	let b = $state([...EXAMPLE_B]);
	let aText = $state(EXAMPLE_A.join(', '));
	let bText = $state(EXAMPLE_B.join(', '));
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const steps = $derived(collect(run(a, b, code)));

	function apply() {
		const pa = parseList(aText);
		const pb = parseList(bText);
		if (!pa || !pb || !validPair(pa, pb)) {
			inputError = true;
			return;
		}
		inputError = false;
		a = pa;
		b = pb;
	}
	function randomize() {
		let pa: number[];
		let pb: number[];
		do {
			pa = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => Math.floor(Math.random() * 7));
			pb = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => Math.floor(Math.random() * 7));
			pa[pa.length - 1] ||= 1;
			pb[pb.length - 1] ||= 1;
		} while (!validPair(pa, pb));
		a = pa;
		b = pb;
		aText = pa.join(', ');
		bText = pb.join(', ');
		inputError = false;
	}
	function example() {
		a = [...EXAMPLE_A];
		b = [...EXAMPLE_B];
		aText = a.join(', ');
		bText = b.join(', ');
		inputError = false;
	}
	async function share() {
		const url = shareUrl(`${HASH_KEY}${a.join('.')}~${b.join('.')}~${currentIndex}`);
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
		const [x, y, k] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		const pa = parseList((x ?? '').replaceAll('.', ','));
		const pb = parseList((y ?? '').replaceAll('.', ','));
		if (!pa || !pb || !validPair(pa, pb)) return;
		a = pa;
		b = pb;
		aText = pa.join(', ');
		bText = pb.join(', ');
		startIndex = Math.max(0, Number(k) || 0);
	});

	// ---------------------------------------------------------------- butterfly diagram geometry
	// Phones get a compact geometry so the diagram is not scaled down to unreadable size.
	let boxWidth = $state(0);
	const narrow = $derived(boxWidth > 0 && boxWidth < 540);
	const CW = $derived(narrow ? 36 : 44);
	const CH = 30;
	const ROWH = 40;
	const GAP = $derived(narrow ? 28 : 66);
	const LEFT = $derived(narrow ? 32 : 46);
	const TOP = 40;
	const RIGHT = $derived(narrow ? 44 : 62);
	const colX = (c: number) => LEFT + c * (CW + GAP);
	const rowY = (r: number) => TOP + r * ROWH;
	const mid = (r: number) => rowY(r) + CH / 2;

	function sameBf(x: Butterfly, y: Butterfly) {
		return x.top === y.top && x.bot === y.bot;
	}
	function stageButterflies(n: number, s: number): Butterfly[] {
		const len = 1 << s;
		const out: Butterfly[] = [];
		for (let i = 0; i < n; i += len) for (let j = 0; j < len / 2; j++) out.push({ top: i + j, bot: i + j + len / 2, w: 0, k: j });
		return out;
	}

	function diagramView(s: FftState) {
		const d = s.diagram!;
		const n = s.n;
		const bits = log2(n);
		const C = d.cols.length;
		const width = colX(C - 1) + CW + RIGHT;
		const height = TOP + n * ROWH;
		// permutation lines col0 -> col1: value at position p in col1 came from src[p]
		const src = Array.from({ length: n }, (_, i) => i);
		for (const [i, j] of d.swaps) [src[i], src[j]] = [src[j], src[i]];
		const perm = src.map((from, to) => ({
			from,
			to,
			mark: (d.swap && (d.swap[0] === to || d.swap[1] === to) ? 'active' : from === to ? 'muted' : undefined) as Mark | undefined,
		}));
		// butterfly lines per stage
		const stages = Array.from({ length: bits }, (_, k) => {
			const st = k + 1;
			const col = st + 1;
			const visible = d.col >= col;
			const current = d.col === col;
			const w = d.wlens[st] ?? 1;
			const bfs = stageButterflies(n, st).map((bf) => {
				const isActive = current && d.active.some((x) => sameBf(x, bf));
				const isDone = !current || d.finished.some((x) => sameBf(x, bf));
				return { ...bf, w: modPow(w, bf.k), mark: (isActive ? 'active' : isDone ? undefined : 'muted') as Mark | undefined };
			});
			return { st, col, visible, bfs, w };
		});
		const activeInputs = new Set<number>();
		const activeOutputs = new Set<number>();
		for (const bf of d.active) {
			activeInputs.add(bf.top).add(bf.bot);
			activeOutputs.add(bf.top).add(bf.bot);
		}
		const cellMark = (c: number, r: number): Mark | undefined => {
			const v = d.cols[c][r];
			if (v === null) return 'muted';
			if (c === 1 && d.swap && (d.swap[0] === r || d.swap[1] === r)) return 'active';
			if (c === d.col && activeOutputs.has(r)) return 'active';
			if (c === d.col - 1 && activeInputs.has(r)) return 'visited';
			if (c === C - 1 && d.col > C - 1) return 'done';
			return undefined;
		};
		const fn = d.which === 'a' ? 'A' : 'B';
		const w = modPow(ROOT, (MOD - 1) / n);
		const rightLabels =
			d.col > C - 1
				? Array.from({ length: n }, (_, k) => (d.which === 'inv' ? `x${sup(k)}` : `${fn}(${modPow(w, k)})`))
				: null;
		return { n, C, width, height, perm, stages, cellMark, rightLabels };
	}
	function sup(k: number) {
		return String(k).replace(/\d/g, (x) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(x)]);
	}
	function colHeader(c: number, s: FftState) {
		if (c === 0) return s.diagram!.which === 'inv' ? 'ĉ' : s.diagram!.which;
		if (c === 1) return text.bitrev;
		if (s.diagram!.scaled && c === s.diagram!.cols.length - 1) return text.scaled;
		return `${text.after} = ${1 << (c - 1)}`;
	}
	function colSub(c: number, s: FftState) {
		const d = s.diagram!;
		if (d.scaled && c === d.cols.length - 1) return `${narrow ? '' : 'n⁻¹ = '}${modPow(s.n, MOD - 2)}`;
		if (c >= 2 && d.wlens[c - 1] !== undefined) return narrow ? `w=${d.wlens[c - 1]}` : `wlen = ${d.wlens[c - 1]}${d.wlens[c - 1] === MOD - 1 ? ' ≡ −1' : ''}`;
		return '';
	}
	function binary(i: number, n: number) {
		return i.toString(2).padStart(log2(n), '0');
	}

	const strip = (values: (number | null)[]) => values.map((v) => (v === null ? '' : v));
	function padMarks(arr: number[], real: number): Record<number, Mark> {
		const m: Record<number, Mark> = {};
		for (let i = real; i < arr.length; i++) m[i] = 'muted';
		return m;
	}
	function mulMarks(s: FftState, which: 'AB' | 'C'): Record<number, Mark> {
		const m: Record<number, Mark> = {};
		for (let i = 0; i < s.n; i++) {
			if (i === s.mulAt) m[i] = which === 'C' ? 'active' : 'visited';
			else if (which === 'C' && s.C && s.C[i] !== null && i < s.mulAt) m[i] = 'done';
		}
		return m;
	}
	const stageIdx = (s: FftState) => STAGES.indexOf(s.stage);
</script>

<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field">
			<span>{text.a}</span>
			<input type="text" bind:value={aText} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} size="12" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field">
			<span>{text.b}</span>
			<input type="text" bind:value={bText} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} size="12" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{labels.invalidInput} ({text.hint}; |a| + |b| − 1 ≤ 8)</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: FftState)}
		<div class="cpv-stack">
			<div>
				<ol class="pipeline">
					{#each STAGES as st, k (st)}
						<li class:now={stageIdx(s) === k} class:past={stageIdx(s) > k}>
							<span class="num">{k + 1}</span>{text.stages[st]}
						</li>
					{/each}
				</ol>
				<p class="note">{text.note}</p>
			</div>

			{#if s.stage === 'pad' || s.stage === 'done'}
				<p class="formula">
					<span>A(x) = {poly(a)}</span>
					<span>B(x) = {poly(b)}</span>
					{#if s.c}<span class="result">C(x) = {poly(s.c.slice(0, s.resultSize))}</span>{/if}
				</p>
				<div class="cpv-row">
					<ArrayStrip title={text.a} values={s.a} marks={padMarks(s.a, a.length)} cellWidth={38} />
					<ArrayStrip title={text.b} values={s.b} marks={padMarks(s.b, b.length)} cellWidth={38} />
					{#if s.c}
						<ArrayStrip
							title={text.c}
							values={s.c}
							marks={{ ...Object.fromEntries(s.c.map((_, i) => [i, i < s.resultSize ? 'done' : 'muted'])) }}
							cellWidth={38}
						/>
					{/if}
				</div>
				<Legend {lang} items={[...(s.c ? [{ mark: 'done' as Mark, label: text.product }] : []), { mark: 'muted', label: text.padded }]} />
			{:else if s.stage === 'mul'}
				<div class="cpv-stack mul">
					<ArrayStrip title={text.A} values={s.A ?? []} marks={mulMarks(s, 'AB')} cellWidth={40} />
					<ArrayStrip title={text.B} values={s.B ?? []} marks={mulMarks(s, 'AB')} cellWidth={40} />
					<ArrayStrip title={text.C} values={strip(s.C ?? [])} marks={mulMarks(s, 'C')} cellWidth={40} />
				</div>
				<Legend {lang} items={[{ mark: 'visited', label: text.legMulIn }, { mark: 'active', label: text.legMulOut }, { mark: 'done', label: text.legMulDone }]} />
			{:else if s.diagram}
				{@const g = diagramView(s)}
				<div bind:clientWidth={boxWidth}>
				<div class="cpv-scroll cpv-fit" use:scrollRegion>
				<svg class="cpv-svg" viewBox={`0 0 ${g.width} ${g.height}`} style={svgFit(g.width)} role="img" aria-label={s.diagram.which === 'a' ? text.diagramA : s.diagram.which === 'b' ? text.diagramB : text.diagramInv}>
					<!-- column headers -->
					{#each Array.from({ length: g.C }, (_, c) => c) as c (c)}
						<text class="cpv-title" x={colX(c) + CW / 2} y="12" text-anchor="middle" style="text-transform:none">{colHeader(c, s)}</text>
						<text class="cpv-sub" x={colX(c) + CW / 2} y="26" text-anchor="middle">{colSub(c, s)}</text>
					{/each}
					<!-- row labels: index and its binary form -->
					{#each Array.from({ length: g.n }, (_, r) => r) as r (r)}
						<text class="cpv-sub" x={LEFT - 8} y={mid(r) - 1} text-anchor="end">{r}</text>
						<text class="cpv-sub" x={LEFT - 8} y={mid(r) + 10} text-anchor="end" style="font-size:10px">{binary(r, g.n)}</text>
					{/each}
					<!-- bit-reversal lines -->
					{#each g.perm as p (p.to)}
						<path class="cpv-edge" data-mark={p.mark} d={`M${colX(0) + CW} ${mid(p.from)} C${colX(0) + CW + GAP / 2} ${mid(p.from)} ${colX(1) - GAP / 2} ${mid(p.to)} ${colX(1)} ${mid(p.to)}`} />
					{/each}
					<!-- butterfly lines -->
					{#each g.stages as st (st.st)}
						{#if st.visible}
							{@const x1 = colX(st.col - 1) + CW}
							{@const x2 = colX(st.col)}
							{#each st.bfs as bf (bf.top)}
								{#each [[bf.top, bf.top], [bf.bot, bf.top], [bf.top, bf.bot], [bf.bot, bf.bot]] as [r1, r2], k (k)}
									<path class="cpv-edge" data-mark={bf.mark} d={`M${x1} ${mid(r1)} L${x2} ${mid(r2)}`} />
								{/each}
							{/each}
							{#each st.bfs as bf (bf.top)}
								{#if bf.w !== 1}
									{@const lw = 12 + String(bf.w).length * 7}
									<g data-mark={bf.mark === 'muted' ? 'muted' : undefined}>
										<rect class="cpv-edge-label-bg" x={x1 + 3} y={mid(bf.bot) - 8} width={lw} height="16" rx="5" />
										<text class="cpv-edge-label" x={x1 + 3 + lw / 2} y={mid(bf.bot) + 4} text-anchor="middle">×{bf.w}</text>
									</g>
								{/if}
							{/each}
						{/if}
					{/each}
					{#if s.diagram.scaled}
						{#each Array.from({ length: g.n }, (_, r) => r) as r (r)}
							<path class="cpv-edge" d={`M${colX(g.C - 2) + CW} ${mid(r)} L${colX(g.C - 1)} ${mid(r)}`} />
						{/each}
					{/if}
					<!-- cells -->
					{#each Array.from({ length: g.C }, (_, c) => c) as c (c)}
						{#each Array.from({ length: g.n }, (_, r) => r) as r (r)}
							{@const v = s.diagram.cols[c][r]}
							<g data-mark={g.cellMark(c, r)}>
								<rect class="cpv-shape" x={colX(c)} y={rowY(r)} width={CW} height={CH} rx="6" />
								<text class="cpv-text" x={colX(c) + CW / 2} y={mid(r) + 5} text-anchor="middle">{v ?? ''}</text>
							</g>
						{/each}
					{/each}
					{#if g.rightLabels}
						{#each g.rightLabels as lab, r (r)}
							<text class="cpv-pointer" x={colX(g.C - 1) + CW + 8} y={mid(r) + 4}>{lab}</text>
						{/each}
					{/if}
				</svg>
				</div>
				</div>
				<Legend
					{lang}
					items={[
						{ mark: 'active', label: text.legActive },
						{ mark: 'visited', label: text.legVisited },
						{ mark: 'muted', label: text.legPending },
						{ mark: 'done', label: text.legDone },
					]}
				/>
				{#if s.A && s.stage !== 'ntt-a'}
					<div class="cpv-row">
						<ArrayStrip title={text.A} values={s.A} cellWidth={38} />
						{#if s.B && s.stage !== 'ntt-b'}<ArrayStrip title={text.B} values={s.B} cellWidth={38} />{/if}
					</div>
				{/if}
			{/if}
		</div>
	{/snippet}
</Player>

<style>
	.pipeline {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.45rem;
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: var(--sl-text-xs);
	}
	.pipeline li {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0;
		padding: 0.2rem 0.65rem 0.2rem 0.25rem;
		border-radius: var(--cp-pill);
		border: 1px solid var(--cp-viz-border);
		color: var(--sl-color-gray-2);
	}
	.pipeline .num {
		display: inline-grid;
		place-items: center;
		width: 1.3rem;
		height: 1.3rem;
		border-radius: 50%;
		background: var(--cp-viz-cell);
		font-weight: 700;
	}
	.pipeline li.past {
		color: var(--sl-color-gray-2);
	}
	.pipeline li.past .num {
		background: var(--cp-mark-done);
		color: var(--cp-mark-done-text);
	}
	.pipeline li.now {
		color: var(--sl-color-text);
		border-color: var(--cp-viz-active);
		font-weight: 600;
	}
	.pipeline li.now .num {
		background: var(--cp-viz-active);
		color: var(--cp-viz-active-text);
	}
	.note {
		margin: 0.4rem 0 0;
		color: var(--sl-color-gray-2);
		font-size: var(--sl-text-xs);
	}
	.formula {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 1.25rem;
		margin: 0;
		font-family: var(--sl-font-mono);
		font-size: var(--sl-text-sm);
	}
	.formula .result {
		color: var(--cp-mark-done-ink);
		font-weight: 700;
	}
	.mul {
		max-width: 26rem;
	}
</style>
