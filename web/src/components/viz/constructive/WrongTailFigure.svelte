<script lang="ts">
	/** Static counterexample figure (no client:): the tail on the wrong side creates an extra minimum. */
	import Figure from '../kit/stepper/Figure.svelte';
	import ArrayPointersView from '../engines/array-pointers/ArrayPointersView.svelte';
	import type { Lang } from '../kit/types';
	import { wrongTail } from './figures';
	let { lang = 'en', caption }: { lang?: Lang; caption?: string } = $props();
	const fig = $derived(wrongTail(lang));
</script>

<Figure {lang} {caption}>
	<ArrayPointersView frame={fig.frame} {lang} />
</Figure>
