<script lang="ts">
	/**
	 * graph-algo engine: one step as a static figure (no JavaScript needed). Use it in .mdx WITHOUT a client:
	 * directive, e.g. <GraphAlgoFrame def={dijkstraDef} step="last" lang="vi" />.
	 */
	import Figure from '../../kit/stepper/Figure.svelte';
	import { pickStep, stepCaption } from '../../kit/stepper/figure';
	import { collect, type Lang } from '../../kit/types';
	import GraphAlgoStage from './GraphAlgoStage.svelte';
	import { autoLayout } from './layout';
	import { sameGraph } from './parse';
	import { tr, type GraphAlgoDef, type GraphInput } from './types';

	interface Props {
		def: GraphAlgoDef;
		lang?: Lang;
		/** Step index (0-based; negative counts from the end) or 'last'. */
		step?: number | 'last';
		/** Another input than the example. */
		input?: GraphInput;
		sel?: Record<string, number>;
		/** Show the step's narration under the figure (default true). */
		caption?: boolean;
	}
	let { def, lang = 'en', step = 0, input, sel, caption = true }: Props = $props();

	const g = $derived(input ?? def.example);
	const values = $derived({ ...Object.fromEntries((def.selectors ?? []).map((s) => [s.id, s.default ?? 0])), ...sel });
	const steps = $derived(collect(def.run(g, values), 2000));
	const s = $derived(pickStep(steps, step === 'last' ? -1 : step));
	const layout = $derived(
		autoLayout(g, def.layout ?? 'auto', def.selectors?.length ? values[def.selectors[0].id] : 0, def.positions && sameGraph(g, def.example) ? def.positions : undefined),
	);
</script>

{#if s}
	<Figure {lang} caption={caption ? stepCaption(s, lang, def.messages) : undefined}>
		<GraphAlgoStage state={s.state} input={g} {layout} legend={def.legend} {lang} title={def.title ? tr(def.title, lang) : undefined} base={def.base ?? 0} />
	</Figure>
{/if}
