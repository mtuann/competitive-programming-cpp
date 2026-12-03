<script lang="ts">
	/** Static figure (no client JS): one step of the 2D Fenwick model, its legend and its message as caption. */
	import Figure from '../kit/stepper/Figure.svelte';
	import { collect, format, type Lang } from '../kit/types';
	import { pickStep, type StepAt } from '../kit/stepper/figure';
	import Fenwick2dView from './Fenwick2dView.svelte';
	import { forestQueries, messages, parseForest, EXAMPLE_TEXT, EXAMPLE_OPS_TEXT } from './fenwick2d';
	import { legendFor } from './view';

	interface Props {
		step: StepAt;
		lang?: Lang;
		grid?: string;
		ops?: string;
	}
	let { step, lang = 'en', grid = EXAMPLE_TEXT, ops = EXAMPLE_OPS_TEXT }: Props = $props();
	const steps = $derived(collect(forestQueries(parseForest(grid, ops)!)));
	const s = $derived(pickStep(steps, step)!);
	const caption = $derived(format(messages[lang][s.msg], { ...s.vars, ...s.args }));
</script>

<Figure {lang} legend={legendFor([s.state], lang)} {caption}>
	<Fenwick2dView state={s.state} {lang} />
</Figure>
