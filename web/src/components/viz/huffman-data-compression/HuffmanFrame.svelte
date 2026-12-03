<script lang="ts">
	/** Static figure of one step of the Huffman demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import HuffmanView from './HuffmanView.svelte';
	import { huffmanDemo, type HuffFrame } from './huffman';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: number[]; bare?: boolean } = $props();
</script>

<DemoFigure demo={huffmanDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: HuffFrame)}<HuffmanView {frame} {lang} />{/snippet}
</DemoFigure>
