<script lang="ts">
	/** Static table of edge lifetimes: one row per edge (in the template's creation order), one column per state; a dot where the edge is alive. */
	import Matrix from '../kit/Matrix.svelte';
	import Figure from '../kit/stepper/Figure.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import { EXAMPLE, lifetimes, type DcInput } from './model';

	let { lang = 'en', input = EXAMPLE, caption }: { lang?: Lang; input?: DcInput; caption?: string } = $props();
	const ivs = $derived(lifetimes(input));
	const T = $derived(input.events.length + 1);
	const rows = $derived(ivs.map((iv) => Array.from({ length: T }, (_, t) => (iv.l <= t && t < iv.r ? '●' : ''))));
	const marks = $derived(Object.fromEntries(ivs.flatMap((iv, r) => Array.from({ length: T }, (_, t) => [`${r},${t}`, (iv.l <= t && t < iv.r ? 'visited' : undefined) as Mark | undefined]))));
	const title = $derived(lang === 'vi' ? 'thời gian sống [l, r) của mỗi cạnh; cột = trạng thái t' : 'lifetime [l, r) of each edge; column = state t');
</script>

<Figure {lang} {caption}>
	<Matrix {rows} {marks} rowHeaders={ivs.map((iv) => `${iv.a}-${iv.b} [${iv.l},${iv.r})`)} colHeaders={Array.from({ length: T }, (_, t) => `t=${t}`)} {title} cellWidth={44} />
</Figure>
