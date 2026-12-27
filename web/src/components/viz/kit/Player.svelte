<script lang="ts" generics="S">
	import type { Snippet } from 'svelte';
	import { onDestroy, onMount } from 'svelte';
	import { format, type Step } from './types';
	import type { PlayerLabels } from './labels';
	import { scrollRegion } from './scroll-region';
	import { playerKey } from './player-keys';
	import { ICONS } from '../../icons/paths';
	import './kit.css';

	interface Props {
		steps: Step<S>[];
		/** Source shown in the code panel; Step.line is 1-based into it. */
		code: string;
		/** Message templates for the current locale. */
		messages: Record<string, string>;
		labels: PlayerLabels;
		/** Draws one state. */
		visual: Snippet<[S, Step<S>]>;
		/** Optional input controls rendered above the drawing. */
		controls?: Snippet;
		/** Step index to open at (e.g. restored from the URL). */
		initialIndex?: number;
		/** Called whenever the step index changes (used for shareable URLs). */
		onindex?: (index: number) => void;
		/**
		 * Share hook: when given, a link button is drawn at the end of the transport row (so it stays
		 * available when `controls` are hidden). Resolve to true when the link was copied.
		 */
		onshare?: () => boolean | Promise<boolean>;
		/**
		 * Key of this visualizer's share links (`#<shareKey>=...`). It is in the server HTML, so that opening such a
		 * link can scroll to the player before it hydrates (share-scroll.ts).
		 */
		shareKey?: string;
	}

	let { steps, code, messages, labels, visual, controls, initialIndex = 0, onindex, onshare, shareKey }: Props = $props();

	let copied = $state(false);
	async function share() {
		if (!onshare) return;
		if (await onshare()) {
			copied = true;
			setTimeout(() => (copied = false), 1500);
		}
	}
	/** prefers-reduced-motion: no smooth scrolling of the code panel (autoplay stays user-started). */
	const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	let index = $state(0);
	let playing = $state(false);
	let speed = $state(1);
	let timer: ReturnType<typeof setInterval> | undefined;
	let codeBox: HTMLElement | undefined = $state();
	/**
	 * Name of the code panel while it scrolls (else undefined). A scrolling <pre> must be keyboard-reachable
	 * (axe: scrollable-region-focusable), so it then becomes a named tab stop, like Expressive Code's blocks;
	 * the number keeps the names unique when a page has several players (axe: landmark-unique).
	 */
	let codeRegionName: string | undefined = $state();
	$effect(() => {
		const box = codeBox;
		if (!box || typeof ResizeObserver !== 'function') return;
		const update = () => {
			const scrolls = box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1;
			const n = [...document.querySelectorAll('.player pre.code')].indexOf(box) + 1;
			codeRegionName = scrolls ? `${labels.codeRegion} ${n}` : undefined;
		};
		const ro = new ResizeObserver(update);
		ro.observe(box);
		if (box.firstElementChild) ro.observe(box.firstElementChild);
		update();
		return () => ro.disconnect();
	});

	/**
	 * Accessible name: "Visualizer 2: Dijkstra", number and nearest heading above, so that the players of one page
	 * can be told apart (they are all tab stops). The server HTML has the plain word.
	 */
	let root: HTMLElement | undefined = $state();
	let name = $state('');
	onMount(() => {
		if (!root) return;
		const n = [...document.querySelectorAll('.player')].indexOf(root) + 1;
		const heading = [...document.querySelectorAll('main :is(h1, h2, h3, h4)')]
			.filter((h) => h.compareDocumentPosition(root!) & Node.DOCUMENT_POSITION_FOLLOWING)
			.at(-1)
			?.textContent?.trim();
		name = `${labels.visualizer} ${n}${heading ? `: ${heading}` : ''}`;
	});

	/** On a phone a long caption scrolls inside the docked bar: a tab stop while it does, and each step starts at its top. */
	let captionBox: HTMLElement | undefined = $state();
	let captionScrolls = $state(false);
	$effect(() => {
		void caption;
		const box = captionBox;
		if (!box) return;
		box.scrollTop = 0;
		const update = () => (captionScrolls = box.scrollHeight > box.clientHeight + 1);
		update();
		if (typeof ResizeObserver !== 'function') return;
		const ro = new ResizeObserver(update);
		ro.observe(box);
		return () => ro.disconnect();
	});

	const codeLines = $derived(code.replace(/\n$/, '').split('\n'));
	const last = $derived(Math.max(steps.length - 1, 0));
	const step = $derived(steps[Math.min(index, last)]);
	const caption = $derived(step ? format(messages[step.msg] ?? step.msg, { ...step.vars, ...step.args }) : '');

	// New input -> new steps: restart from the requested index.
	// A changed initialIndex (e.g. a shared link restored in onMount together with its input) wins over 0.
	let lastSteps: Step<S>[] | undefined;
	let lastInitial: number | undefined;
	$effect(() => {
		const wanted = initialIndex;
		if (steps !== lastSteps || wanted !== lastInitial) {
			const useWanted = lastSteps === undefined || wanted !== lastInitial;
			lastSteps = steps;
			lastInitial = wanted;
			stop();
			index = useWanted ? Math.min(Math.max(wanted, 0), Math.max(steps.length - 1, 0)) : 0;
		}
	});

	$effect(() => {
		onindex?.(index);
	});

	// Keep the active code line visible inside the code panel without scrolling the page.
	$effect(() => {
		const line = step?.line;
		if (!codeBox || !line) return;
		const el = codeBox.querySelector<HTMLElement>(`[data-line="${line}"]`);
		if (!el) return;
		const top = el.offsetTop - codeBox.clientHeight / 2 + el.clientHeight / 2;
		codeBox.scrollTo({ top: Math.max(top, 0), behavior: reducedMotion() ? 'auto' : 'smooth' });
	});

	function go(i: number) {
		index = Math.min(Math.max(i, 0), last);
	}
	function stop() {
		playing = false;
		if (timer) clearInterval(timer);
		timer = undefined;
	}
	function play() {
		if (index >= last) index = 0;
		playing = true;
		timer = setInterval(() => {
			if (index >= last) stop();
			else index += 1;
		}, 900 / speed);
	}
	function toggle() {
		if (playing) stop();
		else play();
	}
	function setSpeed(value: number) {
		speed = value;
		if (playing) {
			stop();
			play();
		}
	}
	function onkey(event: KeyboardEvent) {
		if (!playerKey(event)) return; // the focused control needs this key itself
		const actions: Record<string, () => void> = {
			ArrowRight: () => go(index + 1),
			ArrowLeft: () => go(index - 1),
			' ': toggle,
			Home: () => go(0),
			End: () => go(last),
		};
		const action = actions[event.key];
		if (action) {
			event.preventDefault();
			if (event.key !== ' ') stop();
			action();
		}
	}

	onDestroy(stop);
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	class="player"
	bind:this={root}
	data-cpv-key={shareKey}
	tabindex="0"
	role="group"
	aria-roledescription={labels.roleDescription}
	aria-label={name || labels.visualizer}
	onkeydown={onkey}
>
	{#if controls}
		<div class="controls">{@render controls()}</div>
	{/if}

	<!-- A drawing wider than a phone scrolls inside the stage; scrollRegion makes it a named tab stop then. -->
	<div class="stage cpv-scroll" use:scrollRegion>
		{#if step}{@render visual(step.state, step)}{/if}
	</div>

	<!-- On a phone the caption and the buttons stick to the bottom of the screen together (see .dock). -->
	<!-- Previous / Next use aria-disabled: a button that becomes `disabled` loses the focus, and the next key would
	     then scroll the page instead of stepping. -->
	<div class="dock">
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<p class="caption" aria-live="polite" bind:this={captionBox} tabindex={captionScrolls ? 0 : undefined}>{caption}</p>
		<!-- The page is complete without JavaScript; only the steps need it: say so instead of showing dead buttons. -->
		<noscript>
			<style>
				.player .transport,
				.player .controls {
					display: none !important;
				}
			</style>
			<p class="no-js">{labels.noScript}</p>
		</noscript>
		<div class="transport">
			<button type="button" onclick={() => { stop(); go(0); }} aria-label={labels.reset} title={labels.reset}><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS.first} /></svg></button>
			<button type="button" onclick={() => { stop(); go(index - 1); }} aria-disabled={index === 0} aria-label={labels.prev} title={labels.prev}><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS.prev} /></svg></button>
			<button type="button" class="primary" onclick={toggle} aria-label={playing ? labels.pause : labels.play} title={playing ? labels.pause : labels.play}>
				<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? ICONS.pause : ICONS.play} /></svg> {playing ? labels.pause : labels.play}
			</button>
			<button type="button" onclick={() => { stop(); go(index + 1); }} aria-disabled={index >= last} aria-label={labels.next} title={labels.next}><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS.next} /></svg></button>
			<input
				class="scrub"
				type="range"
				min="0"
				max={last}
				value={index}
				aria-label={labels.step}
				oninput={(e) => { stop(); go(Number((e.currentTarget as HTMLInputElement).value)); }}
			/>
			<span class="counter">{labels.step} {index + 1} {labels.of} {steps.length}</span>
			<label class="speed">
				<span>{labels.speed}</span>
				<select value={String(speed)} onchange={(e) => setSpeed(Number((e.currentTarget as HTMLSelectElement).value))}>
					<option value="0.5">0.5×</option>
					<option value="1">1×</option>
					<option value="2">2×</option>
					<option value="4">4×</option>
				</select>
			</label>
			{#if onshare}
				<button type="button" class="share" onclick={share} aria-label={labels.share} title={labels.share}>{#if copied}{labels.copied}{:else}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS.link} /></svg>{/if}</button>
			{/if}
		</div>
	</div>

	<div class="panels">
		<div class="panel">
			<div class="panel-title">{labels.code}</div>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<pre
				class="code"
				bind:this={codeBox}
				tabindex={codeRegionName ? 0 : undefined}
				role={codeRegionName ? 'region' : undefined}
				aria-label={codeRegionName}><code>{#each codeLines as text, i}<span class="line" class:active={step?.line === i + 1} data-line={i + 1}><span class="ln" aria-hidden="true">{i + 1}</span>{text || ' '}
</span>{/each}</code></pre>
		</div>
		<div class="panel">
			<div class="panel-title">{labels.variables}</div>
			{#if step?.vars && Object.keys(step.vars).length}
				<dl class="vars">
					{#each Object.entries(step.vars) as [name, value]}
						<dt>{name}</dt>
						<dd>{value}</dd>
					{/each}
				</dl>
			{:else}
				<p class="muted">—</p>
			{/if}
			<p class="muted hint">{labels.keyboardHint}</p>
		</div>
	</div>
</div>

<style>
	.player {
		container: cpv-player / inline-size;
		border: 1px solid var(--cp-viz-border);
		background: var(--cp-viz-bg);
		border-radius: var(--cp-radius);
		padding: 1rem;
		margin-block: 1.5rem;
		scroll-margin-top: calc(var(--sl-nav-height, 3.5rem) + var(--sl-mobile-toc-height, 0rem) + 0.75rem);
		display: grid;
		gap: 0.85rem;
		outline: none;
	}
	.player:focus-visible {
		box-shadow: 0 0 0 2px var(--sl-color-accent);
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		align-items: end;
		font-size: var(--sl-text-sm);
	}
	.stage {
		overflow-x: auto;
	}
	.caption {
		margin: 0;
		min-height: 3em;
		padding: 0.6rem 0.8rem;
		border-left: 3px solid var(--cp-viz-active);
		background: color-mix(in srgb, var(--cp-viz-active) 10%, transparent);
		border-radius: 0 0.4rem 0.4rem 0;
		font-size: var(--sl-text-sm);
		line-height: 1.5;
	}
	.caption:focus-visible {
		outline: 2px solid var(--sl-color-accent);
		outline-offset: 2px;
	}
	/* Wide player: no box of its own, the caption and the transport row are rows of the player's grid. */
	.dock {
		display: contents;
	}
	/* The transport row sticks to the bottom of the screen while the player is on screen (it cannot leave the
	   player), so the drawing and the step buttons are visible together on phones and short desktop windows.
	   The negative inline margin lets its background cover the player's padding. */
	.transport {
		position: sticky;
		bottom: 0;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		margin: 0 -0.5rem;
		padding: 0.4rem 0.5rem;
		border-radius: 0.5rem;
		background: var(--cp-viz-bg);
		box-shadow: 0 -1px 0 var(--cp-viz-border);
	}
	/* Present mode: stay above the fixed slide control bar (bottom right, about 3rem tall). */
	.transport button {
		min-width: 2.4rem;
		height: 2.2rem;
		border-radius: 0.4rem;
		border: 1px solid var(--cp-viz-border);
		background: var(--sl-color-bg);
		color: var(--sl-color-text);
		cursor: pointer;
		font-size: 0.95rem;
		margin: 0;
	}
	.ico {
		display: inline-block; /* the site reset makes every svg a block */
		width: 1em;
		height: 1em;
		fill: currentColor;
		vertical-align: -0.12em;
	}
	.transport button.primary {
		white-space: nowrap;
		padding-inline: 0.8rem;
		font-weight: 600;
		background: var(--sl-color-accent);
		border-color: var(--sl-color-accent);
		color: var(--sl-color-black);
	}
	.transport button.share {
		padding-inline: 0.6rem;
		font-size: var(--sl-text-xs);
	}
	/* Touch screens: 44 px buttons (Apple's comfort size) and a speed select of at least 32 px (WCAG 2.5.8: 24 px). */
	@media (pointer: coarse) {
		.transport button {
			min-width: 2.75rem;
			height: 2.75rem;
		}
		.speed select {
			min-height: 2.75rem;
			padding-inline: 0.3rem;
		}
		/* the track stays thin: only the touch area grows */
		.scrub {
			height: 2.75rem;
		}
	}
	.transport button[aria-disabled='true'] {
		opacity: 0.4;
		cursor: default;
	}
	.scrub {
		flex: 1 1 8rem;
		accent-color: var(--sl-color-accent);
		margin: 0;
	}
	.counter,
	.speed {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
		margin: 0;
	}
	.speed {
		display: inline-flex;
		gap: 0.3rem;
		align-items: center;
	}
	.panels {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: 0.75rem;
		margin: 0;
	}
	/* Side by side only when the player itself is wide; the Starlight content column is ~550px. */
	@container cpv-player (max-width: 46rem) {
		.panels {
			grid-template-columns: minmax(0, 1fr);
		}
		/* stacked: lay the variables out in several columns instead of one tall list */
		.vars {
			grid-template-columns: repeat(auto-fill, 5.5rem 6.5rem);
		}
	}
	/* Narrow player (phones): the buttons and the share link share one row, the slider, counter and speed the
	   next one, so the sticky row stays two lines tall instead of three. */
	@container cpv-player (max-width: 30rem) {
		.scrub,
		.counter,
		.speed {
			order: 1;
		}
		.dock {
			display: grid;
			gap: 0.4rem;
			position: sticky;
			bottom: 0;
			z-index: 2;
			margin: 0 -0.5rem;
			padding: 0.4rem 0.5rem;
			border-radius: 0.5rem;
			background: var(--cp-viz-bg);
			box-shadow: 0 -1px 0 var(--cp-viz-border);
		}
		.caption {
			max-height: calc(6em + 1.2rem); /* four lines */
			overflow-y: auto;
		}
		.transport {
			position: static;
			margin: 0;
			padding: 0;
			box-shadow: none;
		}
	}
	/* Short phone screens: while the dock is stuck, its last row (slider, counter, speed) waits below the edge of the
	   screen, so the drawing keeps more room; it comes into view at the end of the player. */
	@media (max-height: 45rem) and (pointer: coarse) {
		@container cpv-player (max-width: 30rem) {
			.dock {
				bottom: -3.15rem;
			}
		}
	}
	.panel {
		border: 1px solid var(--cp-viz-border);
		border-radius: 0.45rem;
		background: var(--sl-color-bg);
		padding: 0.5rem 0.65rem;
		min-width: 0;
		margin: 0;
	}
	.panel-title {
		font-size: var(--sl-text-xs);
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--sl-color-gray-2);
		margin-bottom: 0.35rem;
	}
	.code {
		position: relative; /* offsetTop of lines is measured against this box */
		margin: 0;
		max-height: 15rem;
		overflow: auto;
		font-size: 0.78rem;
		line-height: 1.55;
		background: none;
		padding: 0;
		border: 0;
	}
	.code:focus-visible {
		outline: 2px solid var(--sl-color-accent);
		outline-offset: 2px;
	}
	.line {
		display: block;
		padding-right: 0.5rem;
		border-radius: 0.25rem;
		white-space: pre;
	}
	.line.active {
		background: var(--cp-code-active);
		box-shadow: inset 3px 0 0 var(--cp-viz-active);
	}
	.ln {
		display: inline-block;
		width: 2.2em;
		/* decorative (aria-hidden), dimmer than the code but still >= 4.5:1 on the panel and the active line */
		color: color-mix(in srgb, var(--sl-color-gray-2) 60%, var(--sl-color-gray-3));
		user-select: none;
		text-align: right;
		margin-right: 0.8em;
	}
	.vars {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.2rem 0.8rem;
		margin: 0;
		font-family: var(--sl-font-mono);
		font-size: 0.82rem;
	}
	.vars dt {
		color: var(--sl-color-gray-2);
		margin: 0;
	}
	.vars dd {
		margin: 0;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.muted {
		color: var(--sl-color-gray-2);
		font-size: var(--sl-text-xs);
		margin: 0;
	}
	.hint {
		margin-top: 0.6rem;
	}
	/* Present mode: stay above the fixed slide control bar (bottom right, about 3rem tall). */
	:global(html[data-present]) :is(.dock, .transport) {
		bottom: 3.75rem;
	}
	@media print {
		.transport {
			display: none;
		}
		.dock {
			position: static;
		}
		.caption {
			max-height: none;
		}
	}
</style>
