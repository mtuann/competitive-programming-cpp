<script lang="ts">
	/** Static figure of one step of the x-fast trie demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import XFastView from './XFastView.svelte';
	import { xfastDemo, type XFastInput, type XFrame } from './model';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: XFastInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={xfastDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: XFrame)}<XFastView {frame} {lang} />{/snippet}
</DemoFigure>
