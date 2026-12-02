<script lang="ts" generics="I, F">
	/**
	 * Static figure for one step of an EngineDemo: the drawing plus its narration, no JS needed.
	 * Engines wrap it (`<XFrame demo={...} step={k} lang="vi" />`); pages use it WITHOUT `client:`.
	 */
	import type { Snippet } from 'svelte';
	import type { Lang, Step } from '../types';
	import Figure from './Figure.svelte';
	import { captionOf, pickStep, stepsOf, type EngineDemo } from './demo';

	interface Props {
		demo: EngineDemo<I, F>;
		lang?: Lang;
		/** Step to show; negative counts from the end (-1 = final step). */
		step?: number;
		input?: I;
		/** Hide the narration line. */
		bare?: boolean;
		draw: Snippet<[F, Step<F>]>;
	}
	let { demo, lang = 'en', step = 0, input, bare = false, draw }: Props = $props();
	const steps = $derived(stepsOf(demo, input ?? demo.example, lang));
	const current = $derived(pickStep(steps, step));
</script>

{#if current}
	<Figure {lang} caption={bare ? undefined : captionOf(demo.messages, current, lang)}>
		{@render draw(current.state, current)}
	</Figure>
{/if}
