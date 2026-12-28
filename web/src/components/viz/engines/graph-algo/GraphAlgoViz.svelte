<script lang="ts">
	/**
	 * graph-algo engine: interactive player. A page wraps it once per algorithm:
	 *   <GraphAlgoViz def={dijkstraDef} {lang} />   (inside a tiny DijkstraViz.svelte, hydrated with client:visible)
	 */
	import FieldError from '../../kit/FieldError.svelte';
	import StepPlayer from '../../kit/stepper/StepPlayer.svelte';
	import { playerLabels } from '../../kit/labels';
	import { collect, type Lang } from '../../kit/types';
	import GraphAlgoStage from './GraphAlgoStage.svelte';
	import { engineLabels, type InputError } from './labels';
	import { autoLayout } from './layout';
	import { MAX_M, MAX_N, formatGraph, parseGraph, randomGraph, sameGraph } from './parse';
	import { tr, type GAState, type GraphAlgoDef, type GraphInput } from './types';

	let { def, lang = 'en' }: { def: GraphAlgoDef; lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const L = $derived(engineLabels[lang]);
	const base = $derived(def.base ?? 0);
	const parseOpt = $derived({ directed: def.directed, weighted: def.weighted, weightRange: def.weightRange, base });

	// svelte-ignore state_referenced_locally
	let input = $state<GraphInput>(def.example);
	// svelte-ignore state_referenced_locally
	let text = $state(formatGraph(def.example, def.base ?? 0));
	// svelte-ignore state_referenced_locally
	let sel = $state<Record<string, number>>(Object.fromEntries((def.selectors ?? []).map((s) => [s.id, s.default ?? 0])));
	let error = $state<InputError | null>(null);

	const clamped = $derived(Object.fromEntries(Object.entries(sel).map(([k, v]) => [k, Math.min(Math.max(v, 0), input.n - 1)])));
	const steps = $derived(collect(def.run(input, clamped), 2000));
	const firstSel = $derived(def.selectors?.length ? clamped[def.selectors[0].id] : 0);
	const layout = $derived(
		autoLayout(input, def.layout ?? 'auto', firstSel, def.positions && sameGraph(input, def.example) ? def.positions : undefined),
	);

	function validate(t: string): GraphInput | null {
		const r = parseGraph(t, parseOpt);
		if (!r.ok) {
			error = r.error;
			return null;
		}
		const extra = def.check?.(r.graph);
		if (extra) {
			error = (l: Lang) => tr(extra, l);
			return null;
		}
		error = null;
		return r.graph;
	}
	function apply() {
		const g = validate(text);
		if (g) input = g;
	}
	function randomize() {
		let g = def.example;
		for (let tries = 0; tries < 50; tries += 1) {
			const cand = def.random ? def.random(Math.random) : randomGraph(Math.random, parseOpt);
			if (!def.check?.(cand)) {
				g = cand;
				break;
			}
		}
		input = g;
		text = formatGraph(g, base);
		error = null;
	}
	function example() {
		input = def.example;
		text = formatGraph(def.example, base);
		error = null;
	}

	/** Share link (A1 stepper format `#ga-<key>=<input>~<step>`); input = edges|selectors, e.g. "0-1:4 0-2:1|0". */
	const hashInput = $derived(`${formatGraph(input, base)}|${(def.selectors ?? []).map((s) => clamped[s.id]).join(',')}`);
	function restore(raw: string) {
		if (!raw) return;
		const [g, s] = raw.split('|');
		const graph = validate(g ?? '');
		if (!graph) {
			error = null;
			return;
		}
		const values = (s ?? '').split(',').map(Number);
		const next: Record<string, number> = { ...sel };
		(def.selectors ?? []).forEach((d, i) => {
			const v = values[i];
			if (Number.isInteger(v) && v >= 0 && v < graph.n) next[d.id] = v;
		});
		input = graph;
		text = formatGraph(graph, base);
		sel = next;
	}
</script>

<StepPlayer {steps} code={def.code} messages={def.messages} {lang} hashKey={`ga-${def.key}`} {hashInput} onhashinput={restore}>
		{#snippet controls()}
			{#each def.selectors ?? [] as s (s.id)}
				<label class="cpv-field narrow">
					<span>{tr(s.label, lang)}</span>
					<select value={clamped[s.id]} onchange={(e) => (sel = { ...sel, [s.id]: Number((e.currentTarget as HTMLSelectElement).value) })}>
						{#each Array.from({ length: input.n }, (_, v) => v) as v}<option value={v}>{v + base}</option>{/each}
					</select>
				</label>
			{/each}
			<label class="cpv-field grow">
				<span>{def.directed ? L.edgesDirected(MAX_N, MAX_M) : L.edgesUndirected(MAX_N, MAX_M)}{def.weighted ? `; ${L.weightHint}` : ''}</span>
				<input type="text" bind:value={text} aria-invalid={error !== null} aria-describedby={error !== null ? `${uid}-error` : undefined} spellcheck="false" autocomplete="off" onkeydown={(e) => e.key === 'Enter' && apply()} />
			</label>
			<div class="cpv-buttons">
				<button type="button" onclick={apply}>{labels.apply}</button>
				<button type="button" onclick={randomize}>{labels.random}</button>
				<button type="button" onclick={example}>{labels.example}</button>
			</div>
			{#if error}<FieldError id={`${uid}-error`}>{error(lang)}</FieldError>{/if}
		{/snippet}

		{#snippet visual(s: GAState)}
			<GraphAlgoStage state={s} {input} {layout} legend={def.legend} {lang} title={def.title ? tr(def.title, lang) : undefined} {base} />
		{/snippet}
</StepPlayer>
