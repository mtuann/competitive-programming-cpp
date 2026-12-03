<script lang="ts">
	/** Static figure of whole trees (overview, red-black example): use WITHOUT `client:` in MDX. */
	import Figure from '../kit/stepper/Figure.svelte';
	import type { Lang } from '../kit/types';
	import BstView from './BstView.svelte';
	import type { TreesFig } from './figures';

	let { fig, lang = 'en' }: { fig: TreesFig; lang?: Lang } = $props();
</script>

<Figure {lang}>
	<BstView panels={fig.panels} stats={fig.stats} legend={fig.legend} {lang} />
</Figure>
