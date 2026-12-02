<script lang="ts">
	/**
	 * tree-ops engine: one step as a static figure (no JavaScript). Use it in .mdx WITHOUT a client: directive:
	 *   <TreeOpsFrame def={lcaDef} step="last" lang="vi" />
	 */
	import Figure from '../../kit/stepper/Figure.svelte';
	import { pickStep, stepCaption } from '../../kit/stepper/figure';
	import { collect, type Lang } from '../../kit/types';
	import TreeOpsStage from './TreeOpsStage.svelte';
	import { tr, type TreeInput, type TreeOpsDef } from './types';

	interface Props {
		def: TreeOpsDef;
		lang?: Lang;
		/** Step index (0-based; negative counts from the end) or 'last'. */
		step?: number | 'last';
		input?: TreeInput;
		sel?: Record<string, number>;
		caption?: boolean;
	}
	let { def, lang = 'en', step = 0, input, sel, caption = true }: Props = $props();

	const t = $derived(input ?? def.example);
	const values = $derived({ ...Object.fromEntries((def.selectors ?? []).map((s) => [s.id, s.default ?? 0])), ...sel });
	const steps = $derived(collect(def.run(t, values), 2000));
	const s = $derived(pickStep(steps, step === 'last' ? -1 : step));
</script>

{#if s}
	<Figure {lang} caption={caption ? stepCaption(s, lang, def.messages) : undefined}>
		<TreeOpsStage state={s.state} input={t} legend={def.legend} {lang} title={def.title ? tr(def.title, lang) : undefined} base={def.base ?? 0} />
	</Figure>
{/if}
