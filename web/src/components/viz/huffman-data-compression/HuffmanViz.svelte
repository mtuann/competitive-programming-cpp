<script lang="ts">
	/** Interactive Huffman build: the template's build_huffman_codes, merge by merge. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import HuffmanView from './HuffmanView.svelte';
	import { huffmanDemo, type HuffFrame } from './huffman';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={huffmanDemo} {lang}>
	{#snippet draw(frame: HuffFrame)}<HuffmanView {frame} {lang} />{/snippet}
</DemoPlayer>
