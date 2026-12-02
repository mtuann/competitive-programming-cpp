<script lang="ts" generics="I">
	/**
	 * Interactive strings visualizer (input editor, Run / Random / Example, share link, code panel).
	 * A page wraps it once: `<StringsEngine demo={myDemo} {lang} />` inside a tiny MyViz.svelte.
	 */
	import type { Lang } from '../../kit/types';
	import DemoPlayer from '../../kit/stepper/DemoPlayer.svelte';
	import type { EngineDemo } from '../../kit/stepper/demo';
	import StringView from './StringView.svelte';
	import type { StrFrame } from './types';

	let { demo, lang = 'en', input, readonly = false }: { demo: EngineDemo<I, StrFrame>; lang?: Lang; input?: I; readonly?: boolean } = $props();
</script>

<DemoPlayer {demo} {lang} {input} {readonly}>
	{#snippet draw(frame: StrFrame)}<StringView {frame} {lang} />{/snippet}
</DemoPlayer>
