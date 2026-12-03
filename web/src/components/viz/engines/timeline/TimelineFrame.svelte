<script lang="ts" generics="I">
	/** Static figure of one step (no JS): use WITHOUT `client:` in MDX. */
	import type { Lang } from '../../kit/types';
	import DemoFigure from '../../kit/stepper/DemoFigure.svelte';
	import type { EngineDemo } from '../../kit/stepper/demo';
	import type { StepAt } from '../../kit/stepper/figure';
	import TimelineView from './TimelineView.svelte';
	import type { TlFrame } from './types';

	interface Props {
		demo: EngineDemo<I, TlFrame>;
		lang?: Lang;
		/** 0-based step, negative from the end (-1 = last, the default), or 'last'. */
		step?: StepAt;
		input?: I;
		bare?: boolean;
		/** Note column width (overrides the frames' `noteWidth`): a number or 'auto'. */
		noteWidth?: number | 'auto';
	}
	let { demo, lang = 'en', step = -1, input, bare = false, noteWidth }: Props = $props();
</script>

<DemoFigure {demo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: TlFrame)}<TimelineView {frame} {lang} {noteWidth} />{/snippet}
</DemoFigure>
