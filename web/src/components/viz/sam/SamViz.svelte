<script lang="ts">
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/strings/suffix-automaton.cpp?raw';
	import { EXAMPLE_STRING, extractCode, messages, parseInput, run, type SamState } from './sam';
	import { decodeText, shareUrl } from '../kit/stepper/hash';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const ui = {
		en: {
			input: 'String (lowercase, ≤ 10 letters)',
			strip: 'String being built',
			graph: 'Suffix automaton (column = len)',
			cur: 'new state cur / new edge',
			walked: 'suffix-link walk (p)',
			q: 'q: too long, must split',
			clone: 'suffix-link target (q or the clone)',
			terminal: 'terminal (accepts a suffix)',
			show: 'Show',
			views: { both: 'everything', next: 'transitions', link: 'suffix links' },
			note: 'Solid arrow = transition (labeled by its character). Dashed arrow = suffix link. The prefix states form the main line; clones sit beside it. Small text = the longest string of the state.',
		},
		vi: {
			input: 'Xâu (chữ thường, ≤ 10 chữ)',
			strip: 'Xâu đang dựng',
			graph: 'Automaton hậu tố (cột = len)',
			cur: 'trạng thái mới cur / cạnh mới',
			walked: 'đường đi theo liên kết hậu tố (p)',
			q: 'q: quá dài, phải tách',
			clone: 'đích của liên kết hậu tố (q hoặc bản sao)',
			terminal: 'trạng thái kết thúc (nhận một hậu tố)',
			show: 'Hiển thị',
			views: { both: 'tất cả', next: 'cạnh chuyển', link: 'liên kết hậu tố' },
			note: 'Mũi tên liền = cạnh chuyển (ghi ký tự). Mũi tên nét đứt = liên kết hậu tố (suffix link). Các trạng thái tiền tố nằm trên đường chính; các bản sao nằm bên cạnh. Chữ nhỏ = xâu dài nhất của trạng thái.',
		},
	};
	const text = $derived(ui[lang]);
	const code = extractCode(template);
	const HASH_KEY = '#sam=';

	let word = $state(EXAMPLE_STRING);
	let wordInput = $state(EXAMPLE_STRING);
	const ERROR: Record<Lang, string> = {
		en: 'The string must have 1 to 10 letters a–z, for example abaabb.',
		vi: 'Xâu phải có 1 đến 10 chữ a–z, ví dụ abaabb.',
	};
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);
	const VIEWS = ['both', 'next', 'link'] as const;
	let view = $state<(typeof VIEWS)[number]>('both');

	const steps = $derived(collect(run(word, code)));

	/** Final layout for the whole run, so states never jump around while stepping. */
	let boxWidth = $state(0);
	const layout = $derived.by(() => {
		const final = steps.at(-1)!.state;
		const n = word.length;
		const rowOf = new Map<number, number>();
		const used = new Map<number, number>(); // len -> clone rows used
		for (const v of final.nodes) {
			if (!v.isClone) rowOf.set(v.id, 0);
			else {
				const r = (used.get(v.len) ?? 0) + 1;
				used.set(v.len, r);
				rowOf.set(v.id, r);
			}
		}
		const rows = Math.max(0, ...rowOf.values());
		const R = 18;
		const PAD = R + 8;
		const pos = new Map<number, { x: number; y: number }>();
		const horizontalWidth = Math.max(320, n * 84 + 60);
		// Phones: lay the len axis top-to-bottom so the drawing is not shrunk to unreadable size.
		const vertical = boxWidth > 0 && boxWidth < horizontalWidth * 0.8;
		let width: number;
		let height: number;
		let colW: number;
		if (!vertical) {
			colW = 84;
			width = horizontalWidth;
			const top = 74;
			const rowH = 150;
			height = top + rows * rowH + (rows ? 70 : 96);
			for (const v of final.nodes) {
				const ypx = top + (rowOf.get(v.id) ?? 0) * rowH;
				pos.set(v.id, { x: n === 0 ? 0.5 : v.len / n, y: (ypx - PAD) / (height - 2 * PAD) });
			}
		} else {
			colW = 88;
			const rowW = 120;
			const mainX = 40 + (rows ? rows * rowW : 90);
			width = mainX + 110;
			height = n * colW + 2 * PAD + 10;
			for (const v of final.nodes) {
				const xpx = mainX - (rowOf.get(v.id) ?? 0) * rowW;
				pos.set(v.id, { x: (xpx - PAD) / (width - 2 * PAD), y: n === 0 ? 0.5 : v.len / n });
			}
		}
		return { pos, width, height, R, colW, rowOf };
	});

	function apply() {
		const parsed = parseInput(wordInput);
		if (!parsed) {
			inputError = true;
			return;
		}
		inputError = false;
		word = parsed;
		wordInput = parsed;
	}
	function randomize() {
		const alpha = Math.random() < 0.6 ? 'ab' : 'abc';
		const n = 5 + Math.floor(Math.random() * 4);
		word = Array.from({ length: n }, () => alpha[Math.floor(Math.random() * alpha.length)]).join('');
		wordInput = word;
		inputError = false;
	}
	function example() {
		word = EXAMPLE_STRING;
		wordInput = word;
		inputError = false;
	}
	async function share() {
		const url = shareUrl(`${HASH_KEY}${word}~${currentIndex}`);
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
		const [w, k] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		const parsed = parseInput(w ?? '');
		if (!parsed) return;
		word = parsed;
		wordInput = parsed;
		startIndex = Math.max(0, Number(k) || 0);
	});

	function nodeMark(s: SamState, id: number): Mark | undefined {
		if (s.terminal.includes(id)) return 'done';
		if (s.cur === id) return 'active';
		if (s.clone === id) return 'candidate';
		if (s.q === id) return s.conflict && s.clone === null ? 'bad' : s.conflict ? undefined : 'candidate';
		if (s.walked.includes(id)) return 'visited';
		return undefined;
	}
	function graph(s: SamState) {
		const { pos, colW, rowOf } = layout;
		const nodes = s.nodes.map((v) => ({
			id: v.id,
			label: v.id,
			x: pos.get(v.id)!.x,
			y: pos.get(v.id)!.y,
			sub: v.id === 0 ? 'ε' : v.longest,
			mark: nodeMark(s, v.id),
		}));
		const hotE = new Set(s.hotEdges.map(([a, c]) => `${a}:${c}`));
		const hotL = new Set(s.hotLinks);
		const edges: { from: number; to: number; label?: string; mark?: Mark; dashed?: boolean; bend?: number }[] = [];
		for (const v of view === 'link' ? [] : s.nodes) {
			for (const [c, to] of Object.entries(v.next)) {
				const span = s.nodes[to].len - v.len;
				const sameRow = rowOf.get(v.id) === rowOf.get(to);
				const bend = sameRow && span > 1 ? -Math.min(90, 16 + span * colW * 0.22) : 0;
				edges.push({ from: v.id, to, label: c, mark: hotE.has(`${v.id}:${c}`) ? 'active' : undefined, bend });
			}
		}
		for (const v of view === 'next' ? [] : s.nodes) {
			if (v.link < 0) continue;
			const span = v.len - s.nodes[v.link].len;
			const sameRow = rowOf.get(v.id) === rowOf.get(v.link);
			edges.push({
				from: v.id,
				to: v.link,
				dashed: true,
				mark: hotL.has(v.id) ? 'active' : 'candidate',
				bend: sameRow ? -Math.min(150, 84 + span * 14) : 18,
			});
		}
		// highlighted edges last so they are drawn on top
		edges.sort((a, b) => Number(a.mark === 'active') - Number(b.mark === 'active'));
		return { nodes, edges };
	}
	function stripMarks(s: SamState) {
		const marks: Record<number, Mark> = {};
		for (let i = 0; i < s.s.length; i++) {
			if (i < s.done) marks[i] = 'visited';
			else if (i === s.done && s.cur !== null) marks[i] = 'active';
			else marks[i] = 'muted';
		}
		return marks;
	}
</script>

<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field">
			<span>{text.input}</span>
			<input type="text" bind:value={wordInput} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} size="14" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		<div class="cpv-field">
			<span>{text.show}</span>
			<div class="cpv-buttons">
				{#each VIEWS as v (v)}
					<button type="button" aria-pressed={view === v} onclick={() => (view = v)}>{text.views[v]}</button>
				{/each}
			</div>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{ERROR[lang]}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: SamState)}
		{@const g = graph(s)}
		<div class="cpv-stack">
			<div class="strip">
				<ArrayStrip title={text.strip} values={s.s.split('')} marks={stripMarks(s)} indexBase={1} cellWidth={34} />
			</div>
			<div bind:clientWidth={boxWidth}>
			<GraphView title={text.graph} directed nodes={g.nodes} edges={g.edges} width={layout.width} height={layout.height} radius={layout.R} />
			</div>
			<div>
				<Legend
					{lang}
					items={[
						{ mark: 'active', label: text.cur },
						{ mark: 'visited', label: text.walked },
						{ mark: 'bad', label: text.q },
						{ mark: 'candidate', label: text.clone },
						{ mark: 'done', label: text.terminal },
					]}
				/>
				<p class="note">{text.note}</p>
			</div>
		</div>
	{/snippet}
</Player>

<style>
	.strip {
		max-width: 26rem;
	}
	.note {
		margin: 0.35rem 0 0;
		color: var(--sl-color-gray-2);
		font-size: var(--sl-text-xs);
	}
</style>
