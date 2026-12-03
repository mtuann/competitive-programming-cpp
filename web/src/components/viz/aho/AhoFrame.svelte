<script lang="ts">
	/**
	 * One state of the Aho-Corasick model as a static figure (no JS): the trie with failure links and
	 * output links, optionally the text strip. Use it in MDX WITHOUT `client:`, with a figure from
	 * figures.ts: <AhoFrame figure={stepFigure('scanR', 'vi')} lang="vi" />.
	 */
	import TreeView from '../kit/TreeView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Lang } from '../kit/types';
	import { bracketOf, links, textMarks, treeNodes } from './aho-draw';
	import type { AhoFigure } from './figures';

	let { figure, lang = 'en' }: { figure: AhoFigure; lang?: Lang } = $props();
	const s = $derived(figure.state);
	const opts = $derived({ root: figure.root, allDict: figure.allDict, noLinks: figure.noLinks });
</script>

<figure class="aho-frame">
	<TreeView title={figure.title} nodes={treeNodes(s, opts)} extraEdges={links(s, opts)} />
	{#if figure.showText}
		<ArrayStrip
			title={lang === 'vi' ? 'văn bản' : 'text'}
			values={s.text.split('')}
			marks={textMarks(s)}
			pointers={s.pos >= 0 && s.pos < s.text.length ? [{ at: s.pos, label: 'i' }] : []}
			bracket={bracketOf(s)}
			cellWidth={30}
		/>
	{/if}
	{#if figure.legend.length}<Legend {lang} items={figure.legend} />{/if}
</figure>

<style>
	.aho-frame {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		margin: 1rem 0;
	}
	.aho-frame > :global(svg) {
		max-width: 100%;
	}
</style>
