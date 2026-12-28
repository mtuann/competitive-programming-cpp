<script lang="ts">
	/**
	 * tree-ops engine: interactive player. A page wraps it once per algorithm:
	 *   <TreeOpsViz def={lcaDef} {lang} />   (inside a tiny LcaViz.svelte, hydrated with client:visible)
	 */
	import FieldError from '../../kit/FieldError.svelte';
	import StepPlayer from '../../kit/stepper/StepPlayer.svelte';
	import { playerLabels } from '../../kit/labels';
	import { collect, type Lang } from '../../kit/types';
	import { engineLabels, type InputError } from '../graph-algo/labels';
	import TreeOpsStage from './TreeOpsStage.svelte';
	import { MAX_TREE_N, formatTree, parseTree, randomTree } from './parse';
	import { tr, type TOState, type TreeInput, type TreeOpsDef } from './types';

	let { def, lang = 'en' }: { def: TreeOpsDef; lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const L = $derived(engineLabels[lang]);
	const base = $derived(def.base ?? 0);

	// svelte-ignore state_referenced_locally
	let input = $state<TreeInput>(def.example);
	// svelte-ignore state_referenced_locally
	let text = $state(formatTree(def.example, def.base ?? 0));
	// svelte-ignore state_referenced_locally
	let sel = $state<Record<string, number>>(Object.fromEntries((def.selectors ?? []).map((s) => [s.id, s.default ?? 0])));
	let error = $state<InputError | null>(null);

	const clamped = $derived(Object.fromEntries(Object.entries(sel).map(([k, v]) => [k, Math.min(Math.max(v, 0), input.n - 1)])));
	const steps = $derived(collect(def.run(input, clamped), 2000));

	function validate(t: string): TreeInput | null {
		const r = parseTree(t, undefined, base);
		if (!r.ok) {
			error = r.error;
			return null;
		}
		const extra = def.check?.(r.tree);
		if (extra) {
			error = (l: Lang) => tr(extra, l);
			return null;
		}
		error = null;
		return r.tree;
	}
	function apply() {
		const t = validate(text);
		if (t) input = t;
	}
	function randomize() {
		let t = def.example;
		for (let tries = 0; tries < 50; tries += 1) {
			const cand = def.random ? def.random(Math.random) : randomTree(Math.random);
			if (!def.check?.(cand)) {
				t = cand;
				break;
			}
		}
		input = t;
		text = formatTree(t, base);
		error = null;
	}
	function example() {
		input = def.example;
		text = formatTree(def.example, base);
		error = null;
	}

	/** Share link (A1 stepper format `#to-<key>=<input>~<step>`); input = parents|selectors, e.g. "-1 0 0 1|3,2". */
	const hashInput = $derived(`${formatTree(input, base)}|${(def.selectors ?? []).map((s) => clamped[s.id]).join(',')}`);
	function restore(raw: string) {
		const [p, s] = raw.split('|');
		const tree = validate(p ?? '');
		if (!tree) {
			error = null;
			return;
		}
		const values = (s ?? '').split(',').map(Number);
		const next: Record<string, number> = { ...sel };
		(def.selectors ?? []).forEach((d, i) => {
			const v = values[i];
			if (Number.isInteger(v) && v >= 0 && v < tree.n) next[d.id] = v;
		});
		input = tree;
		text = formatTree(tree, base);
		sel = next;
	}
</script>

<StepPlayer {steps} code={def.code} messages={def.messages} {lang} hashKey={`to-${def.key}`} {hashInput} onhashinput={restore}>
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
				<span>{L.treeInput(MAX_TREE_N, base)}</span>
				<input type="text" bind:value={text} aria-invalid={error !== null} aria-describedby={error !== null ? `${uid}-error` : undefined} spellcheck="false" autocomplete="off" onkeydown={(e) => e.key === 'Enter' && apply()} />
			</label>
			<div class="cpv-buttons">
				<button type="button" onclick={apply}>{labels.apply}</button>
				<button type="button" onclick={randomize}>{labels.random}</button>
				<button type="button" onclick={example}>{labels.example}</button>
			</div>
			{#if error}<FieldError id={`${uid}-error`}>{error(lang)}</FieldError>{/if}
		{/snippet}

		{#snippet visual(s: TOState)}
			<TreeOpsStage state={s} {input} legend={def.legend} {lang} title={def.title ? tr(def.title, lang) : undefined} {base} />
		{/snippet}
</StepPlayer>
