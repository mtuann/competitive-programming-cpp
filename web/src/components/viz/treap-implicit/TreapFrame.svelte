<script lang="ts">
	/** Static figure of one step of the implicit treap demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import TreapView from './TreapView.svelte';
	import { treapDemo, type TreapFrame, type TreapInput } from './model';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: TreapInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={treapDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: TreapFrame)}<TreapView {frame} {lang} />{/snippet}
</DemoFigure>
