<script lang="ts">
	/** Interactive implicit treap: split, merge and lazy reverse. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import TreapView from './TreapView.svelte';
	import { treapDemo, type TreapFrame } from './model';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={treapDemo} {lang}>
	{#snippet draw(frame: TreapFrame)}<TreapView {frame} {lang} />{/snippet}
</DemoPlayer>
