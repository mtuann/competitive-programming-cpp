<script lang="ts" module>
	export type EmptyKind = 'no-results' | 'not-written' | 'empty';
</script>

<script lang="ts">
	/**
	 * Friendly empty state: illustration, title, hint, one action. Static (renders with no client JS); usable in
	 * Svelte islands directly (pass `lang`) and in MDX through EmptyState.astro.
	 *
	 * Kinds pick the default texts and art: no-results (a filter matched nothing), not-written (a page or a
	 * visualizer that is not there yet), empty (a list the reader has not filled yet, e.g. "Your status").
	 * The art is Đức / Duck (detective, building, sleeping) and is decorative (`fun-only`); with `duck={false}`
	 * a neutral drawing is used instead, which stays when fun mode is off.
	 */
	import type { Snippet } from 'svelte';
	import '../fun-mode/fun-mode.css';
	import DuckArt from '../mascot/DuckArt.svelte';
	import type { Pose } from '../mascot/duck';

	type Lang = 'en' | 'vi';
	interface Props {
		kind?: EmptyKind;
		lang?: Lang;
		title?: string;
		/** Hint text; the `children` snippet replaces it (for links or code). */
		hint?: string;
		/** A link action … */
		actionHref?: string;
		actionLabel?: string;
		/** … or a button action (e.g. "Clear filters" in the Finder). */
		onaction?: () => void;
		/** Show the mascot (default) or a neutral drawing. */
		duck?: boolean;
		pose?: Pose;
		/** sm: one line high, for inline lists; md: default. */
		size?: 'sm' | 'md';
		illustration?: Snippet;
		children?: Snippet;
	}
	let {
		kind = 'empty',
		lang = 'en',
		title,
		hint,
		actionHref,
		actionLabel,
		onaction,
		duck = true,
		pose,
		size = 'md',
		illustration,
		children,
	}: Props = $props();

	const DEFAULTS: Record<Lang, Record<EmptyKind, { title: string; hint: string; action: string }>> = {
		en: {
			'no-results': {
				title: 'Nothing matches these filters',
				hint: 'Remove one filter, or try another judge or difficulty.',
				action: 'Clear filters',
			},
			'not-written': {
				title: 'Not written yet',
				hint: 'This part is still being built. The rest of the page works without it.',
				action: 'See the roadmap',
			},
			empty: {
				title: 'Nothing here yet',
				hint: 'Mark a problem To do, and it shows up here.',
				action: 'Open the Problem Finder',
			},
		},
		vi: {
			'no-results': {
				title: 'Không có gì khớp với bộ lọc',
				hint: 'Bỏ bớt một bộ lọc, hoặc thử trang chấm hay độ khó khác.',
				action: 'Xóa bộ lọc',
			},
			'not-written': {
				title: 'Phần này chưa được viết',
				hint: 'Phần này vẫn đang được xây. Phần còn lại của trang vẫn dùng được bình thường.',
				action: 'Xem kế hoạch phát triển',
			},
			empty: {
				title: 'Ở đây chưa có gì',
				hint: 'Đánh dấu một bài là "Cần làm", bài đó sẽ hiện ở đây.',
				action: 'Mở trang Tìm bài',
			},
		},
	};
	const POSE: Record<EmptyKind, Pose> = { 'no-results': 'detective', 'not-written': 'building', empty: 'sleeping' };

	const d = $derived(DEFAULTS[lang][kind]);
	const label = $derived(actionLabel ?? d.action);
	const hasAction = $derived(!!actionHref || !!onaction);
</script>

<div class={`cp-empty not-content es-${size} es-${kind}`} role="status">
	{#snippet neutral()}
		<svg viewBox="0 0 96 96" width={size === 'sm' ? 56 : 88} height={size === 'sm' ? 56 : 88} aria-hidden="true" class="es-neutral">
			{#if kind === 'no-results'}
				<rect x="14" y="20" width="50" height="58" rx="8" class="paper" />
				<path d="M24 36h30M24 47h22M24 58h26" class="dash" />
				<circle cx="60" cy="56" r="15" class="lens" />
				<path d="M71 67 L84 80" class="handle" />
			{:else if kind === 'not-written'}
				<rect x="18" y="14" width="56" height="68" rx="8" class="paper dashed" />
				<path d="M30 32h32M30 44h20" class="dash" />
				<path d="M44 74 L62 56 L70 64 L52 82 Z" class="pencil" />
				<path d="M62 56 L68 50 L76 58 L70 64" class="pencil-tip" />
			{:else}
				<path d="M14 52 L24 30 H72 L82 52 V74 A6 6 0 0 1 76 80 H20 A6 6 0 0 1 14 74 Z" class="paper" />
				<path d="M14 52 H34 L38 60 H58 L62 52 H82" class="tray" />
			{/if}
		</svg>
	{/snippet}
	<div class="es-art">
		{#if illustration}
			{@render illustration()}
		{:else if duck}
			<span class="fun-only"><DuckArt pose={pose ?? POSE[kind]} size={size === 'sm' ? 56 : 96} {lang} decorative /></span>
			<span class="es-alt">{@render neutral()}</span>
		{:else}
			{@render neutral()}
		{/if}
	</div>
	<div class="es-text">
		<p class="es-title">{title ?? d.title}</p>
		<div class="es-hint">
			{#if children}{@render children()}{:else}{hint ?? d.hint}{/if}
		</div>
		{#if hasAction}
			{#if onaction}
				<button type="button" class="es-action" onclick={onaction}>{label}</button>
			{:else}
				<a class="es-action" href={actionHref}>{label} →</a>
			{/if}
		{/if}
	</div>
</div>

<style>
	.cp-empty {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin: 1rem 0;
		padding: 1rem 1.2rem;
		border: 1.5px dashed var(--cp-viz-border);
		border-radius: 0.9rem;
		background: color-mix(in srgb, var(--cp-viz-bg) 70%, transparent);
	}
	.es-md {
		flex-direction: column;
		text-align: center;
		padding: 1.4rem 1.2rem 1.3rem;
	}
	@media (min-width: 36rem) {
		.es-md {
			flex-direction: row;
			text-align: left;
			padding-left: 1.6rem;
		}
	}
	.es-art {
		flex: none;
		line-height: 0;
	}
	.es-alt {
		display: none;
	}
	:global(:root[data-fun='off']) .es-alt {
		display: inline;
	}
	.es-text {
		min-width: 0;
		display: grid;
		gap: 0.3rem;
		justify-items: start;
	}
	.es-md .es-text {
		justify-items: center;
	}
	@media (min-width: 36rem) {
		.es-md .es-text {
			justify-items: start;
		}
	}
	.es-title {
		margin: 0;
		font-weight: 700;
		font-size: var(--sl-text-base);
		color: var(--sl-color-white);
	}
	.es-sm .es-title {
		font-size: var(--sl-text-sm);
	}
	.es-hint {
		font-size: var(--sl-text-sm);
		line-height: 1.5;
		color: var(--sl-color-gray-2);
	}
	.es-hint :global(p) {
		margin: 0;
	}
	.es-action {
		margin-top: 0.35rem;
		padding: 0.3rem 0.85rem;
		border: 1px solid var(--sl-color-accent);
		border-radius: var(--cp-pill);
		background: var(--sl-color-accent-low);
		color: var(--sl-color-white);
		font: inherit;
		font-size: var(--sl-text-sm);
		font-weight: 600;
		text-decoration: none;
		cursor: pointer;
	}
	.es-action:hover {
		background: color-mix(in srgb, var(--sl-color-accent) 30%, var(--sl-color-accent-low));
	}
	.es-action:focus-visible {
		outline: 2px solid var(--sl-color-accent);
		outline-offset: 2px;
	}
	.es-neutral .paper {
		fill: var(--cp-viz-cell);
		stroke: var(--cp-viz-node-stroke);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	.es-neutral .dashed {
		stroke-dasharray: 6 5;
	}
	.es-neutral .dash {
		stroke: var(--cp-viz-edge);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-dasharray: 2 6;
	}
	.es-neutral .lens {
		fill: color-mix(in srgb, var(--sl-color-accent) 18%, transparent);
		stroke: var(--sl-color-accent);
		stroke-width: 3.5;
	}
	.es-neutral .handle {
		stroke: var(--sl-color-accent);
		stroke-width: 6;
		stroke-linecap: round;
	}
	.es-neutral .pencil {
		fill: var(--cp-viz-active);
		stroke: var(--cp-viz-active-text);
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
	.es-neutral .pencil-tip {
		fill: var(--cp-mark-bad);
		stroke: var(--cp-viz-active-text);
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
	.es-neutral .tray {
		fill: none;
		stroke: var(--cp-viz-node-stroke);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
</style>
