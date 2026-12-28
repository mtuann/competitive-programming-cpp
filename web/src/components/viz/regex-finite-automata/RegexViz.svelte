<script lang="ts">
	import FieldError from '../kit/FieldError.svelte';
	import StepPlayer from '../kit/stepper/StepPlayer.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/strings/regex-thompson-nfa.cpp?raw';
	import { CONCAT, EXAMPLE_REGEX, EXAMPLE_TEXT, extractCode, layoutNfa, messages, parseInput, run, type RxState } from './regex';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const ui = {
		en: {
			regex: 'Regex (a-z . | * + ? ( ), ≤ 14)',
			text: 'Text (a-z, ≤ 12, may be empty)',
			postfix: 'Postfix (· = concatenation)',
			textStrip: 'Text',
			graph: 'Thompson NFA',
			stack: 'Fragment stack',
			set: 'Current state set',
			created: 'new state / state that reads the character',
			active: 'in the current set',
			stuck: 'cannot read the character',
			accept: 'accepting state reached',
			note: 'Solid arrow = reads one character. Dashed arrow = epsilon move of a split state. Small text: the character a state reads, ε for a split, ✓ for the accepting state.',
			empty: 'empty',
		},
		vi: {
			regex: 'Biểu thức (a-z . | * + ? ( ), ≤ 14)',
			text: 'Văn bản (a-z, ≤ 12, có thể rỗng)',
			postfix: 'Dạng hậu tố (· = phép nối)',
			textStrip: 'Văn bản',
			graph: 'NFA Thompson',
			stack: 'Ngăn xếp các mảnh',
			set: 'Tập trạng thái hiện tại',
			created: 'trạng thái mới / trạng thái đọc được ký tự',
			active: 'thuộc tập hiện tại',
			stuck: 'không đọc được ký tự',
			accept: 'đã tới trạng thái chấp nhận',
			note: 'Mũi tên liền = đọc một ký tự. Mũi tên nét đứt = bước epsilon của trạng thái rẽ nhánh. Chữ nhỏ: ký tự mà trạng thái đọc, ε cho trạng thái rẽ nhánh, ✓ cho trạng thái chấp nhận.',
			empty: 'rỗng',
		},
	};
	const text = $derived(ui[lang]);
	const code = extractCode(template);

	let regex = $state(EXAMPLE_REGEX);
	let word = $state(EXAMPLE_TEXT);
	let regexInput = $state(EXAMPLE_REGEX);
	let wordInput = $state(EXAMPLE_TEXT);
	const ERROR: Record<Lang, string> = {
		en: 'The regex must be well formed (brackets closed, no empty part) with at most 14 characters from a–z . | * + ? ( ), for example (a|b)*abb; the text has at most 12 letters a–z.',
		vi: 'Biểu thức phải đúng cú pháp (ngoặc đóng đủ, không có phần rỗng), tối đa 14 ký tự trong a–z . | * + ? ( ), ví dụ (a|b)*abb; văn bản có tối đa 12 chữ a–z.',
	};
	let inputError = $state(false);

	const steps = $derived(collect(run(regex, word, code)));
	const final = $derived(steps.find((s) => s.msg === 'accept')!.state);
	const layout = $derived.by(() => {
		const pos = layoutNfa({ states: final.nodes, start: final.start, accept: final.accept });
		const xs = new Set([...pos.values()].map((p) => p.x)).size;
		const rows = Math.max(1, ...[...pos.values()].reduce((m, p) => m.set(p.x, (m.get(p.x) ?? 0) + 1), new Map<number, number>()).values());
		return { pos, width: Math.max(300, xs * 78), height: Math.max(110, rows * 74) };
	});

	const EXAMPLES: [string, string][] = [
		['(a|b)*abb', 'babb'],
		['a(b|c)*d', 'abcbd'],
		['colou?r', 'colour'],
		['(ab)+', 'ababa'],
		['a.c|b+', 'bbb'],
		['(a|ab)(c|bc)', 'abc'],
	];
	function apply() {
		const parsed = parseInput(regexInput, wordInput);
		if (!parsed) {
			inputError = true;
			return;
		}
		set(parsed.regex, parsed.text);
	}
	function set(r: string, t: string) {
		regex = regexInput = r;
		word = wordInput = t;
		inputError = false;
	}
	function randomize() {
		const [r, t] = EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)];
		set(r, t);
	}
	/** Input of a shared link: `<regex>~<text>`. */
	function restore(_: string, parts: string[] | null) {
		const parsed = parseInput(parts?.[0] ?? '', parts?.[1] ?? '');
		if (parsed) set(parsed.regex, parsed.text);
	}

	function nodeMark(s: RxState, id: number): Mark | undefined {
		if (s.phase === 'build') return s.created.includes(id) ? 'active' : undefined;
		if (s.verdict === 'match' && id === s.accept) return 'done';
		if (s.moved.includes(id)) return 'active';
		if (s.stuck.includes(id)) return 'bad';
		if (s.active.includes(id)) return 'candidate';
		return undefined;
	}
	function graph(s: RxState) {
		const nodes = s.nodes.map((v) => ({
			id: v.id,
			label: v.id,
			x: layout.pos.get(v.id)?.x ?? 0,
			y: layout.pos.get(v.id)?.y ?? 0,
			sub: v.type === 'SPLIT' ? 'ε' : v.type === 'MATCH' ? '✓' : v.ch,
			mark: nodeMark(s, v.id),
		}));
		const edges: { from: number; to: number; label?: string; mark?: Mark; dashed?: boolean }[] = [];
		for (const v of s.nodes) {
			if (v.type === 'SPLIT') {
				for (const u of [v.out1, v.out2]) if (u >= 0 && u < s.nodes.length) edges.push({ from: v.id, to: u, dashed: true });
			} else if (v.out1 >= 0 && v.out1 < s.nodes.length) {
				edges.push({ from: v.id, to: v.out1, label: v.ch, mark: s.moved.includes(v.id) ? 'active' : undefined });
			}
		}
		return { nodes, edges };
	}
	function postfixMarks(s: RxState) {
		const marks: Record<number, Mark> = {};
		for (let i = 0; i < s.postfix.length; i++) marks[i] = i < s.k ? 'visited' : i === s.k ? 'active' : 'muted';
		return marks;
	}
	function textMarks(s: RxState) {
		const marks: Record<number, Mark> = {};
		for (let i = 0; i < s.text.length; i++) {
			if (s.phase === 'build') marks[i] = 'muted';
			else if (i < s.pos) marks[i] = 'visited';
			else if (i === s.pos && s.moved.length + s.stuck.length > 0) marks[i] = 'active';
		}
		return marks;
	}
</script>

<StepPlayer {steps} {code} {messages} {lang} hashKey="regex" hashInput={[regex, word]} onhashinput={restore}>
	{#snippet controls()}
		<label class="cpv-field">
			<span>{text.regex}</span>
			<input type="text" bind:value={regexInput} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} size="14" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field">
			<span>{text.text}</span>
			<input type="text" bind:value={wordInput} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} size="12" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => set(EXAMPLE_REGEX, EXAMPLE_TEXT)}>{labels.example}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{ERROR[lang]}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: RxState)}
		{@const g = graph(s)}
		<div class="cpv-stack">
			<div class="cpv-row">
				<div class="strip">
					<ArrayStrip title={text.postfix} values={[...s.postfix].map((c) => (c === CONCAT ? '·' : c))} marks={postfixMarks(s)} cellWidth={28} />
				</div>
				{#if s.text.length}
					<div class="strip">
						<ArrayStrip title={text.textStrip} values={s.text.split('')} marks={textMarks(s)} indexBase={0} cellWidth={30} />
					</div>
				{/if}
			</div>
			<GraphView title={text.graph} directed autoBend nodes={g.nodes} edges={g.edges} width={layout.width} height={layout.height} radius={16} />
			<p class="info">
				{#if s.phase === 'build'}
					<strong>{text.stack}:</strong>
					{s.fragments.length ? s.fragments.map((f) => `[${f.text} @ ${f.start}]`).join('  ') : text.empty}
				{:else}
					<strong>{text.set}:</strong>
					{s.active.length ? `{${[...s.active].sort((a, b) => a - b).join(', ')}}` : '∅'}
				{/if}
			</p>
			<div>
				<Legend
					{lang}
					items={[
						{ mark: 'active', label: text.created },
						{ mark: 'candidate', label: text.active },
						{ mark: 'bad', label: text.stuck },
						{ mark: 'done', label: text.accept },
					]}
				/>
				<p class="note">{text.note}</p>
			</div>
		</div>
	{/snippet}
</StepPlayer>

<style>
	.strip {
		max-width: 24rem;
	}
	.info {
		margin: 0;
		font-size: var(--sl-text-sm);
		font-family: var(--sl-font-mono, monospace);
	}
	.note {
		margin: 0.35rem 0 0;
		color: var(--sl-color-gray-2);
		font-size: var(--sl-text-xs);
	}
</style>
