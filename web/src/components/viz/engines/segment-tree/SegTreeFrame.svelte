<script lang="ts" generics="I">
	/**
	 * One step of a segment-tree demo as a static figure (no JS). Use it in MDX WITHOUT `client:`:
	 *   <SegTreeFrame demo={sumQueryDemo} step="last" lang="vi" />
	 * `step`: 0-based index, negative counts from the end (-1 = last), or 'last'.
	 */
	import type { Lang } from '../../kit/types';
	import DemoFigure from '../../kit/stepper/DemoFigure.svelte';
	import type { EngineDemo } from '../../kit/stepper/demo';
	import SegTreeView from './SegTreeView.svelte';
	import type { StFrame } from './types';

	interface Props {
		demo: EngineDemo<I, StFrame>;
		lang?: Lang;
		step?: number | 'last';
		input?: I;
		/** Hide the narration caption. */
		bare?: boolean;
	}
	let { demo, lang = 'en', step = 'last', input, bare = false }: Props = $props();
	const index = $derived(step === 'last' ? -1 : step);
</script>

<DemoFigure {demo} {lang} step={index} {input} {bare}>
	{#snippet draw(frame: StFrame)}<SegTreeView {frame} {lang} />{/snippet}
</DemoFigure>
