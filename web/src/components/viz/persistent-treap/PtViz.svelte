<script lang="ts">
	/** Interactive persistent treap on list versions: merge with the size coin, split from the front or the back, path copying. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import BstView from '../balanced-bsts/BstView.svelte';
	import { ptreapDemo, type PtFrame } from './ptreap';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={ptreapDemo} {lang}>
	{#snippet draw(frame: PtFrame)}<BstView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoPlayer>
