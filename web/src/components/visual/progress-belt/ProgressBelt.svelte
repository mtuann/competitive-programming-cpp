<script lang="ts">
	/**
	 * Ladder progress belt (client island). Reads the Problem Finder's status log from localStorage after mount
	 * and shows the belt earned on this ladder. Server render and "no data / no storage" both show the empty
	 * belt, so nothing breaks without JS or without a log. Use it through LadderBelt.astro, which computes `items`.
	 */
	import { onMount } from 'svelte';
	import terms from '../../../lib/site-terms.json';
	import { LOG_KEY, PROGRESS_EVENT, parseLog } from '../../finder/progress';
	import { BELTS, BELT_COLOR, BELT_LINE, BELT_NAME, computeBelt, type BeltMode, type Lang, type LadderItem, type Status } from './belt';

	interface Props {
		items: LadderItem[];
		lang?: Lang;
		mode?: BeltMode;
		/** Link to the Problem Finder filtered to this topic. */
		finderHref?: string;
		/** Ladder name for the accessible label, e.g. "Prefix Sums". */
		name?: string;
	}
	let { items, lang = 'en', mode = 'fraction', finderHref, name }: Props = $props();

	let log = $state<Record<string, Status>>({});
	let ready = $state(false);

	onMount(() => {
		const read = () => {
			try {
				log = parseLog(window.localStorage.getItem(LOG_KEY)) as Record<string, Status>;
			} catch {
				log = {};
			}
		};
		read();
		ready = true;
		const onStorage = (e: StorageEvent) => {
			if (e.key === LOG_KEY || e.key === null) read();
		};
		const onVisible = () => document.visibilityState === 'visible' && read();
		window.addEventListener('storage', onStorage);
		// a ProblemList "Done" box on this page changed the log (the storage event only reaches other tabs)
		window.addEventListener(PROGRESS_EVENT, read);
		document.addEventListener('visibilitychange', onVisible);
		return () => {
			window.removeEventListener('storage', onStorage);
			window.removeEventListener(PROGRESS_EVENT, read);
			document.removeEventListener('visibilitychange', onVisible);
		};
	});

	const r = $derived(computeBelt(items, log, mode));
	const c = $derived(BELT_COLOR[r.belt]);
	const T = $derived(
		{
			en: {
				label: (n?: string) => (n ? `Your belt on the ${n} ladder` : 'Your belt on this ladder'),
				solved: (s: number, t: number) => `${s} / ${t} solved`,
				attempted: (a: number) => `${a} attempted`,
				tiers: terms.tiers.en,
				next: (b: string) => `next: ${b}`,
				finder: 'All problems in the Problem Finder',
				waiting: 'Tick “Done” next to a problem in the lists on its topic page, or mark it solved in the Problem Finder, and your belt appears here (saved only in this browser).',
				thresholds: 'Belts at 20, 40, 60, 80 and 100% solved',
			},
			vi: {
				label: (n?: string) => (n ? `Đai của bạn ở thang ${n}` : 'Đai của bạn ở thang này'),
				solved: (s: number, t: number) => `đã giải ${s} / ${t}`,
				attempted: (a: number) => `${a} bài đang thử`,
				tiers: terms.tiers.vi,
				next: (b: string) => `tiếp theo: ${b}`,
				finder: 'Xem mọi bài trong trang Tìm bài',
				waiting: 'Tích ô “Đã làm” cạnh một bài trong danh sách bài tập ở trang chủ đề, hoặc đánh dấu đã giải trong trang Tìm bài, đai của bạn sẽ hiện ở đây (chỉ lưu trên trình duyệt này).',
				thresholds: 'Lên đai ở mốc 20, 40, 60, 80 và 100% số bài',
			},
		}[lang],
	);
	const shown = $derived(ready ? r.belt : 'none');
	const ticks = [0.2, 0.4, 0.6, 0.8, 1];
	// right tail: left edge (107,68)→(133,109), right edge (122,64)→(148,100); t runs down the tail
	const L = (t: number) => [107 + 26 * t, 68 + 41 * t];
	const R = (t: number) => [122 + 26 * t, 64 + 36 * t];
	const pt = (p: number[]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
	const quad = (t: number) => `M${pt(L(t))} L${pt(R(t))} L148 100 L133 109 Z`;
	const mix = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
	const line = (t: number) => `M${pt(mix(L(t), R(t), 0.12))} L${pt(mix(L(t), R(t), 0.88))}`;
	const stripeTs = [0.68, 0.78, 0.88];
	</script>

{#if items.length > 0}
	<div class="cp-belt not-content" role="group" aria-label={T.label(name)} data-belt={shown}>
		<div class="pb-art" style={`--belt:${BELT_COLOR[shown].fill};--edge:${BELT_COLOR[shown].edge}`}>
			<svg viewBox="0 0 220 116" aria-hidden="true">
				<!-- band around the waist, curving down in the middle -->
				<path class="band" d="M6 30 Q110 50 214 30 L214 54 Q110 74 6 54 Z" />
				{#if shown !== 'none'}
					<path class="shine" d="M8 33.5 Q110 53.5 212 33.5" />
					<path class="stitch" d="M8 38 Q110 58 212 38" />
					<path class="stitch" d="M8 49 Q110 69 212 49" />
				{/if}
				<!-- tails -->
				<path class="tail" d="M100 64 L115 68 L92 110 L76 103 Z" />
				<path class="tail" d="M107 68 L122 64 L148 100 L133 109 Z" />
				{#if shown !== 'none'}
					<path class="tip" d={quad(0.58)} />
					{#each stripeTs.slice(0, ready ? r.stripes : 0) as t}
						<path class="stripe" d={line(t)} />
					{/each}
				{/if}
				<!-- knot -->
				<rect class="knot" x="95" y="40" width="34" height="30" rx="7" transform="rotate(-6 112 55)" />
				<path class="fold" d="M100 47 L124 63" transform="rotate(-6 112 55)" />
			</svg>
		</div>

		<div class="pb-text">
			<p class="pb-head">
				<strong>{BELT_NAME[lang][shown]}</strong>
				{#if ready && r.next && shown !== 'none'}<span class="pb-next">· {T.next(BELT_NAME[lang][r.next])}</span>{/if}
			</p>
			{#if ready}
				<p class="pb-line">{BELT_LINE[lang][r.belt]}</p>
			{:else}
				<p class="pb-line">{T.waiting}</p>
			{/if}

			{#if mode === 'fraction'}
				<div class="pb-track" title={T.thresholds}>
					<div class="pb-fill" style={`width:${(ready ? r.fraction : 0) * 100}%`}></div>
					{#each ticks as t, i}
						<span class="pb-tick" style={`left:${t * 100}%;--tick:${BELT_COLOR[BELTS[i + 2]].fill};--tick-edge:${BELT_COLOR[BELTS[i + 2]].edge}`}></span>
					{/each}
				</div>
			{/if}

			<ul class="pb-tiers">
				{#each r.tiers.filter((t) => t.total > 0) as t}
					<li>
						<span class="pb-tname">{T.tiers[t.tier]}</span>
						<span class="pb-dots" aria-hidden="true">
							{#each Array(t.total) as _, i}<span class:on={ready && i < t.solved}></span>{/each}
						</span>
						<span class="pb-count">{ready ? t.solved : 0}/{t.total}</span>
					</li>
				{/each}
			</ul>

			<p class="pb-foot">
				<span>{T.solved(ready ? r.solved : 0, r.total)}{#if ready && r.attempted > 0}{' · '}{T.attempted(r.attempted)}{/if}</span>
				{#if finderHref}<a href={finderHref}>{T.finder} →</a>{/if}
			</p>
		</div>
	</div>
{/if}

<style>
	.cp-belt {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.4rem 1.1rem;
		align-items: center;
		margin: 1rem 0;
		padding: 0.85rem 1rem 0.8rem;
		border: 1px solid var(--cp-viz-border);
		border-radius: var(--cp-radius-l);
		background: var(--cp-viz-bg);
	}
	@media (min-width: 40rem) {
		.cp-belt {
			grid-template-columns: 12.5rem minmax(0, 1fr);
		}
	}
	.pb-art {
		max-width: 14rem;
		width: 100%;
		justify-self: center;
	}
	.pb-art svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.band,
	.tail,
	.knot {
		fill: var(--belt);
		stroke: var(--edge);
		stroke-width: 1.6;
		stroke-linejoin: round;
	}
	[data-belt='none'] .band,
	[data-belt='none'] .tail,
	[data-belt='none'] .knot {
		fill: color-mix(in srgb, var(--sl-color-gray-5) 50%, transparent);
		stroke-dasharray: 5 4;
	}
	.stitch {
		fill: none;
		stroke: var(--edge);
		stroke-width: 1;
		stroke-dasharray: 3 3;
		opacity: 0.75;
	}
	.shine {
		fill: none;
		stroke: #fff;
		stroke-width: 2;
		stroke-linecap: round;
		opacity: 0.22;
	}
	.fold {
		fill: none;
		stroke: var(--edge);
		stroke-width: 1.6;
		stroke-linecap: round;
	}
	.tip {
		fill: #1b1c20;
		stroke: var(--edge);
		stroke-width: 1.2;
	}
	[data-belt='black'] .tip {
		fill: #b3262c;
	}
	.stripe {
		stroke: #f3f0e6;
		stroke-width: 2.6;
		stroke-linecap: round;
	}
	.pb-text {
		min-width: 0;
		display: grid;
		gap: 0.35rem;
	}
	.pb-text p {
		margin: 0;
	}
	.pb-head {
		font-size: var(--sl-text-base);
		color: var(--sl-color-white);
	}
	.pb-next {
		margin-left: 0.3rem;
		font-size: var(--sl-text-sm);
		color: var(--sl-color-gray-2);
	}
	.pb-line {
		font-size: var(--sl-text-sm);
		color: var(--sl-color-gray-2);
		line-height: 1.45;
	}
	.pb-track {
		position: relative;
		height: 0.5rem;
		margin: 0.35rem 0.3rem 0.25rem 0;
		border-radius: var(--cp-pill);
		background: var(--cp-viz-cell);
	}
	.pb-fill {
		position: absolute;
		inset: 0 auto 0 0;
		border-radius: var(--cp-pill);
		background: var(--cp-mark-done);
		transition: width 0.5s ease;
	}
	.pb-tick {
		position: absolute;
		top: 50%;
		width: 0.7rem;
		height: 0.7rem;
		transform: translate(-50%, -50%);
		border-radius: 50%;
		background: var(--tick);
		border: 1.5px solid var(--tick-edge);
		box-shadow: 0 0 0 2px var(--cp-viz-bg);
	}
	.pb-tiers {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 1rem;
		list-style: none;
		margin: 0.1rem 0 0;
		padding: 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.pb-tiers li {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		margin: 0;
	}
	.pb-tname {
		font-weight: 600;
	}
	.pb-dots {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 2px;
		max-width: 9rem;
	}
	.pb-dots span {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 2px;
		background: var(--cp-viz-cell);
		border: 1px solid var(--cp-viz-border);
	}
	.pb-dots span.on {
		background: var(--cp-mark-done);
		border-color: var(--cp-mark-done);
	}
	.pb-count {
		font-family: var(--sl-font-mono);
		color: var(--sl-color-gray-2);
	}
	.pb-foot {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.2rem 1rem;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.pb-foot a {
		display: inline-block;
		padding-block: 0.2rem;
		color: var(--sl-color-accent-high);
	}
	@media (prefers-reduced-motion: reduce) {
		.pb-fill {
			transition: none;
		}
	}
</style>
