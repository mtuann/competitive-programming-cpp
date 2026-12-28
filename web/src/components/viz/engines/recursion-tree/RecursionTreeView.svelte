<script lang="ts">
	/**
	 * Draws one RecursionTreeState: the tree (kit/TreeView), the call stack beside it, an optional memo strip.
	 * Pure render: works server-side without client:*.
	 */
	import ArrayStrip from '../../kit/ArrayStrip.svelte';
	import TreeView from '../../kit/TreeView.svelte';
	import type { Mark } from '../../kit/marks';
	import type { Lang } from '../../kit/types';
	import { recursionText } from './labels';
	import { markOf, subOf, type RecursionTreeState } from './recursion-tree';

	interface Props {
		state: RecursionTreeState;
		lang?: Lang;
		/** Hide the call-stack panel (e.g. for a small static figure). */
		hideStack?: boolean;
		nodeWidth?: number;
	}
	let { state: s, lang = 'en', hideStack = false, nodeWidth }: Props = $props();
	const text = $derived(recursionText[lang]);

	const EDGE: Partial<Record<string, Mark>> = { running: 'active', waiting: 'visited' };
	const treeNodes = $derived(
		s.nodes.map((n) => ({
			id: n.id,
			parent: n.parent,
			label: n.label,
			sub: subOf(n),
			badge: n.badge,
			mark: markOf(n),
			edgeMark: n.edgeMark ?? EDGE[n.status],
		})),
	);

	const FH = 26;
	const FG = 4;
	const frames = $derived([...s.stack].reverse().map((id) => s.nodes[id]));
	const FW = $derived(Math.max(96, 18 + Math.max(0, ...frames.map((f) => (f.frame ?? f.label).length)) * 7.6));
	const stackH = $derived(Math.max(1, frames.length) * (FH + FG));

	const memoMarks = $derived.by(() => {
		const m: Record<number, Mark> = {};
		if (!s.memo) return m;
		s.memo.values.forEach((v, k) => {
			if (v === null) m[k] = 'muted';
		});
		if (s.memo.hit !== undefined && s.memo.hit !== null) m[s.memo.hit] = 'candidate';
		if (s.memo.write !== undefined && s.memo.write !== null) m[s.memo.write] = 'active';
		return m;
	});
</script>

<div class="rt-wrap"><div class="rt" class:with-stack={!hideStack}>
	<div class="tree">
		{#if s.nodes.length}
			<TreeView nodes={treeNodes} {nodeWidth} label={text.tree} />
		{/if}
	</div>
	{#if !hideStack}
		<div class="stack">
			<div class="stack-title">{text.stack}</div>
			<svg class="cpv-svg" viewBox={`0 0 ${FW + 2} ${stackH}`} style={`width:${FW + 2}px;max-width:100%`} role="img" aria-label={text.stack}>
				{#if frames.length === 0}
					<text class="cpv-sub" x="4" y={FH / 2 + 4}>{text.empty}</text>
				{/if}
				{#each frames as f, k (f.id)}
					<g data-mark={k === 0 ? 'active' : 'visited'}>
						<rect class="cpv-shape" x="1" y={k * (FH + FG) + 1} width={FW} height={FH} rx="5" />
						<text class="cpv-text" x={FW / 2 + 1} y={k * (FH + FG) + FH / 2 + 5} text-anchor="middle" style="font-size: 12px">{f.frame ?? f.label}</text>
					</g>
				{/each}
			</svg>
			{#if s.note}<p class="note">{s.note}</p>{/if}
		</div>
	{/if}
</div></div>
{#if s.memo}
	<div class="memo">
		<ArrayStrip
			title={s.memo.title ?? text.memo}
			values={s.memo.values.map((v) => (v === null ? '?' : v))}
			marks={memoMarks}
			indexBase={null}
			subs={s.memo.keys}
		/>
	</div>
{/if}

<style>
	.rt-wrap {
		container-type: inline-size;
		margin: 0;
	}
	.rt {
		display: grid;
		gap: 0.75rem 1.25rem;
		align-items: start;
	}
	.tree,
	.stack,
	.memo {
		min-width: 0;
		margin: 0;
	}
	.tree {
		overflow-x: auto;
	}
	@container (min-width: 40rem) {
		.with-stack {
			grid-template-columns: minmax(0, 1fr) auto;
		}
	}
	.stack {
		display: grid;
		gap: 0.3rem;
		justify-items: start;
	}
	.stack > :global(*) {
		margin: 0;
	}
	.stack-title {
		font-size: var(--sl-text-xs);
		font-weight: 600;
		color: var(--sl-color-gray-2);
		margin: 0;
	}
	.note {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
		margin: 0;
		font-family: var(--sl-font-mono);
	}
	.memo {
		margin-top: 0.5rem;
		max-width: 32rem;
	}
</style>
