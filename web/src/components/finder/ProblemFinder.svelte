<script lang="ts">
	import { onMount, untrack } from 'svelte';
	// Per-topic reference cards (sources, microtopics, related pages): fetched only once a topic is picked.
	import topicUrl from '../../../../data/topic-catalog.json?url';
	import {
		DEFAULT_STATE,
		LOG_KEY,
		PRESETS,
		SIZES,
		SORTS,
		STATUSES,
		activeFilterCount,
		activePreset,
		applyPreset,
		areaOptions,
		bucketOptions,
		cleanState,
		clearFilters,
		countProblems,
		crumbsOf,
		emptyKind,
		difficultyOptions,
		docHref,
		filterAndSort,
		linksOf,
		logCounts,
		markItem,
		parseLog,
		presetCount,
		sizeLimit,
		sourceOptions,
		VI_SOURCE,
		stateFromParams,
		stateToParams,
		statusOf,
		topicCardName,
		topicOptions,
		yearOptions,
		type FinderState,
		type Item,
		type Lang,
		type PresetName,
		type Status,
		type StatusLog,
		type TopicCard,
	} from './finder';
	import { loadItems } from './load';
	import { PROGRESS_EVENT } from './progress';
	import { STRINGS, fmt } from './strings';
	import EmptyState from '../visual/empty-state/EmptyState.svelte';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const t = $derived(STRINGS[lang]);
	const uid = Math.random().toString(36).slice(2, 8);

	// raw: thousands of rows, replaced as a whole and never edited in place
	let items = $state.raw<Item[]>([]);
	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let f = $state<FinderState>({ ...DEFAULT_STATE });
	// Phones: the eight dropdowns fold behind one button so the results start on the first screen (CSS shows the
	// button and hides the grid only under 40rem; wider screens always show the grid).
	let showFilters = $state(false);
	const activeFilters = $derived(
		[f.area, f.topic, f.difficulty, f.status, f.kind, f.source, f.bucket, f.year].filter((v) => v !== '').length,
	);
	let log = $state.raw<StatusLog>({});
	// The marks the list was last filtered and sorted by. A new mark shows on its card at once, and the card moves only
	// with the next change of filters, so it does not jump away from the pointer or drop the keyboard focus.
	let listLog = $state.raw<StatusLog>({});
	let storageOk = $state(true);
	let memoryOnly = $state(false); // storage blocked: the head script keeps the marks in memory for this visit
	let pages = $state(1);
	let contestError = $state(false);

	function readLog() {
		try {
			log = parseLog(window.localStorage.getItem(LOG_KEY));
		} catch {
			storageOk = false; // keep the marks of this visit
		}
	}
	function writeLog(next: StatusLog) {
		try {
			window.localStorage.setItem(LOG_KEY, JSON.stringify(next));
			storageOk = true;
		} catch {
			storageOk = false;
		}
	}

	onMount(() => {
		try {
			f = stateFromParams(new URLSearchParams(window.location.search));
		} catch {
			/* keep defaults */
		}
		memoryOnly = document.documentElement.dataset.storage === 'off';
		readLog();
		listLog = log;
		const onStorage = (e: StorageEvent) => {
			if (e.key === LOG_KEY || e.key === null) readLog();
		};
		// Back from a topic page: the browser may show this page as it was before the reader ticked a problem there.
		const onVisible = () => document.visibilityState === 'visible' && storageOk && readLog();
		window.addEventListener('storage', onStorage);
		window.addEventListener('pageshow', onVisible);
		window.addEventListener(PROGRESS_EVENT, readLog);
		document.addEventListener('visibilitychange', onVisible);
		loadItems(lang)
			.then((data) => {
				items = data.items;
				contestError = data.contestError;
				if (!contestError) f = cleanState(f, items);
				phase = 'ready';
			})
			.catch(() => (phase = 'error'));
		return () => {
			window.removeEventListener('storage', onStorage);
			window.removeEventListener('pageshow', onVisible);
			window.removeEventListener(PROGRESS_EVENT, readLog);
			document.removeEventListener('visibilitychange', onVisible);
		};
	});

	// Keep the URL shareable: ?area=graphs&difficulty=easy …
	$effect(() => {
		if (phase !== 'ready') return;
		const qs = stateToParams(f).toString();
		try {
			const url = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
			window.history.replaceState(window.history.state, '', url);
		} catch {
			/* ignore */
		}
	});

	// New filters → start again from the first page of results, ordered by the marks of now.
	$effect(() => {
		JSON.stringify(f);
		untrack(() => {
			pages = 1;
			listLog = log;
		});
	});

	const results = $derived(filterAndSort(items, f, listLog));
	const limit = $derived(sizeLimit(f.size, results.length));
	const visible = $derived(results.slice(0, limit * pages));
	const remaining = $derived(results.length - visible.length);
	const preset = $derived(activePreset(f));
	const counts = $derived(logCounts(log, items));
	const presetCounts = $derived(Object.fromEntries(PRESETS.map((p) => [p, presetCount(p, items, log)])) as Record<PresetName, number>);

	const areas = $derived(areaOptions(items));
	const topics = $derived(topicOptions(items, f.area));
	const difficulties = $derived(difficultyOptions(items));
	const sources = $derived(sourceOptions(items));
	const total = $derived(countProblems(items));
	const viCount = $derived(countProblems(items.filter((i) => i.vi)));
	const buckets = $derived(bucketOptions(items.filter((i) => i.kind === 'external')));
	const years = $derived(yearOptions(items));

	function onArea() {
		if (f.topic && !topics.some((o) => o.value === f.topic)) f.topic = '';
	}
	function onKind() {
		if (f.kind === 'repo' || f.kind === 'contest') f.bucket = '';
		if (f.kind && f.kind !== 'contest') f.year = '';
	}
	function mark(item: Item, value: string) {
		if (storageOk) readLog(); // another tab may have written since
		log = markItem(log, item, value as Status | '');
		writeLog(log);
		if (storageOk) window.dispatchEvent(new Event(PROGRESS_EVENT));
	}

	// ---------------------------------------------------------------- search field
	let searchInput: HTMLInputElement | undefined;
	let typing: ReturnType<typeof setTimeout> | undefined;
	/** With a very long list on screen, wait for a pause in the typing before drawing it again. */
	function onSearch(value: string) {
		clearTimeout(typing);
		if (visible.length > 500) typing = setTimeout(() => (f.q = value), 150);
		else f.q = value;
	}
	/** Replaces all filters (a preset or "Clear filters"), and the text of the search field with them. */
	function setFilters(next: FinderState) {
		clearTimeout(typing);
		f = next;
		if (searchInput) searchInput.value = next.q;
	}
	function shuffle() {
		f.seed = (Math.floor(Math.random() * 1e9) % 999_983) + 2;
		f.sort = 'random';
	}

	// ---------------------------------------------------------------- topic card
	let topicCards = $state<Record<string, TopicCard> | null>(null);
	let topicPhase = $state<'idle' | 'loading' | 'ready' | 'error'>('idle');
	$effect(() => {
		if (!f.topic || topicPhase !== 'idle') return;
		topicPhase = 'loading';
		fetch(topicUrl)
			.then((r) => r.json())
			.then((data: Record<string, TopicCard>) => {
				topicCards = data;
				topicPhase = 'ready';
			})
			.catch(() => (topicPhase = 'error'));
	});
	const card = $derived(f.topic && topicCards ? topicCards[f.topic] : undefined);
	const cardSources = $derived(
		card
			? ([
					['learning', card.learning ?? []],
					['practice', card.practice ?? []],
					['followUp', card.follow_up ?? []],
				] as const)
			: [],
	);
	const cardMore = $derived(card ? cardSources.reduce((n, [, l]) => n + l.length, 0) + (card.companions?.length ?? 0) : 0);
	const site = (route: string | undefined) => docHref(route, import.meta.env.BASE_URL, lang);

	const areaLabel = (a: string) => t.areas[a] ?? a;
	const diffLabel = (d: string) => t.difficulties[d] ?? d;
	const bucketLabel = (b: string) => t.buckets[b] ?? b;
	const solvedish = $derived(counts.solved + counts.reviewed);
	const pct = $derived(total ? (100 * solvedish) / total : 0);
</script>

<div class="pf not-content" lang={lang}>
	<section class="pf-quick" aria-labelledby="pf-quick-{uid}">
		<div class="pf-quick-head">
			<h2 id="pf-quick-{uid}">{t.quickStart}</h2>
			{#if phase === 'ready'}
				<div class="pf-progress" title={t.savedLocal}>
					<span>{fmt(t.progress, { solved: counts.solved, reviewed: counts.reviewed, total })}</span>
					<span class="pf-bar" aria-hidden="true"><span style="width: {pct}%"></span></span>
					{#if Object.keys(log).length}<a href={t.progressHref}>{t.progressLink}</a>{/if}
				</div>
			{/if}
		</div>
		<div class="pf-presets">
			{#each PRESETS as p (p)}
				<button
					type="button"
					class="pf-preset"
					data-preset={p}
					aria-pressed={preset === p}
					disabled={phase !== 'ready'}
					onclick={() => setFilters(preset === p ? clearFilters(f) : applyPreset(p, f))}
				>
					<span class="pf-preset-top">
						<span class="pf-preset-title">{t.presets[p].title}</span>
						<span class="pf-preset-count">{phase === 'ready' ? presetCounts[p] : '–'}</span>
					</span>
					<span class="pf-preset-body">{t.presets[p].body}</span>
				</button>
			{/each}
		</div>
	</section>

	<section class="pf-filters" role="search" aria-label={t.filters}>
		<label class="cpv-field pf-search">
			<span>{t.search}</span>
			<input type="search" bind:this={searchInput} value={f.q} oninput={(e) => onSearch(e.currentTarget.value)} placeholder={t.searchPlaceholder} autocomplete="off" spellcheck="false" />
		</label>
		<button
			type="button"
			class="pf-filters-toggle"
			aria-expanded={showFilters}
			aria-controls="pf-grid"
			onclick={() => (showFilters = !showFilters)}
		>
			{t.filters}{activeFilters ? ` · ${activeFilters}` : ''}
			<span aria-hidden="true">{showFilters ? '▴' : '▾'}</span>
		</button>
		<div class="pf-grid" id="pf-grid" class:pf-folded={!showFilters}>
			<label class="cpv-field">
				<span>{t.area}</span>
				<select bind:value={f.area} onchange={onArea}>
					<option value="">{t.all}</option>
					{#each areas as o (o.value)}<option value={o.value}>{areaLabel(o.value)} ({o.count})</option>{/each}
				</select>
			</label>
			<label class="cpv-field">
				<span>{t.topic}</span>
				<select bind:value={f.topic}>
					<option value="">{t.all}</option>
					{#each topics as o (o.value)}<option value={o.value}>{f.area ? '' : `${areaLabel(o.value.split('/')[0])} › `}{o.label} ({o.count})</option>{/each}
				</select>
			</label>
			<label class="cpv-field">
				<span>{t.difficulty}</span>
				<select bind:value={f.difficulty}>
					<option value="">{t.all}</option>
					{#each difficulties as o (o.value)}<option value={o.value}>{diffLabel(o.value)} ({o.count})</option>{/each}
				</select>
			</label>
			<label class="cpv-field">
				<span>{t.status}</span>
				<select bind:value={f.status}>
					<option value="">{t.all}</option>
					<option value="new">{t.statusFilter.new}</option>
					{#each STATUSES as s (s)}<option value={s}>{t.statuses[s]} ({counts[s]})</option>{/each}
					<option value="logged">{t.statusFilter.logged}</option>
				</select>
			</label>
			<label class="cpv-field">
				<span>{t.kind}</span>
				<select bind:value={f.kind} onchange={onKind}>
					<option value="">{t.all}</option>
					<option value="repo">{t.kinds.repo}</option>
					<option value="external">{t.kinds.external}</option>
					<option value="contest">{t.kinds.contest}</option>
				</select>
			</label>
			<label class="cpv-field">
				<span>{t.source}</span>
				<select bind:value={f.source}>
					<option value="">{t.all}</option>
					<option value={VI_SOURCE}>{t.viSource} ({viCount})</option>
					{#each sources as o (o.value)}<option value={o.value}>{o.label} ({o.count})</option>{/each}
				</select>
			</label>
			<label class="cpv-field">
				<span>{t.bucket}</span>
				<select bind:value={f.bucket} disabled={f.kind === 'repo' || f.kind === 'contest'}>
					<option value="">{t.all}</option>
					{#each buckets as o (o.value)}<option value={o.value}>{bucketLabel(o.value)} ({o.count})</option>{/each}
				</select>
			</label>
			<label class="cpv-field">
				<span>{t.year}</span>
				<select bind:value={f.year} disabled={f.kind === 'repo' || f.kind === 'external'}>
					<option value="">{t.all}</option>
					{#each years as o (o.value)}<option value={o.value}>{o.label} ({o.count})</option>{/each}
				</select>
			</label>
		</div>
	</section>

	{#if f.topic && topicPhase !== 'idle'}
		<section class="pf-topic" aria-label={t.topicCard.label}>
			{#if topicPhase === 'loading'}
				<p class="pf-note">{t.topicCard.loading}</p>
			{:else if topicPhase === 'error'}
				<p class="cpv-error">{t.topicCard.error}</p>
			{:else if card}
				<div class="pf-topic-head">
					<h3>
						<span class="pf-topic-area">{areaLabel(f.topic.split('/')[0])} ›</span>
						{topics.find((o) => o.value === f.topic)?.label ?? topicCardName(card, f.topic)}
					</h3>
					<div class="pf-links">
						{#if card.topic_path}<a href={site(card.topic_path)}>{t.links.tutorial}</a>{/if}
						{#if card.ladder_path}<a href={site(card.ladder_path)}>{t.links.ladder}</a>{/if}
					</div>
				</div>
				{#if card.summary}<p class="pf-topic-summary" lang="en">{card.summary}</p>{/if}
				<p class="pf-topic-counts">{fmt(t.topicCard.counts, { r: card.repo_problems ?? 0, x: card.external_problems ?? 0 })}</p>
				{#if card.microtopics?.length}
					<p class="pf-topic-micro">
						<span>{t.topicCard.microtopics}:</span>
						{#each card.microtopics as m (m)}<span class="pf-tag" lang="en">{m}</span>{/each}
					</p>
				{/if}
				{#if cardMore > 0}
					<details class="pf-topic-more">
						<summary>{fmt(t.topicCard.more, { n: cardMore })}</summary>
						<div class="pf-topic-cols">
							{#each cardSources as [key, list] (key)}
								{#if list.length}
									<div>
										<h4>{t.topicCard[key]}</h4>
										<ul>
											{#each list as src (src.url)}
												<li>
													<a href={src.url} target="_blank" rel="noopener" lang="en">{src.label}</a>
													<span class="pf-kind">{t.sourceKinds[src.kind] ?? src.kind}</span>
												</li>
											{/each}
										</ul>
									</div>
								{/if}
							{/each}
							{#if card.companions?.length}
								<div>
									<h4>{t.topicCard.companions}</h4>
									<ul>
										{#each card.companions as c (c.path + c.label)}
											<li><a href={site(c.path)} lang="en">{c.label}</a></li>
										{/each}
									</ul>
								</div>
							{/if}
						</div>
					</details>
				{/if}
			{/if}
		</section>
	{/if}

	<div class="pf-bar-row">
		<p class="pf-count" aria-live="polite">
			{#if phase === 'ready'}
				<strong>{results.length === 1 ? t.matchingOne : fmt(t.matching, { m: results.length })}</strong>
				{#if results.length > visible.length}<span> · {fmt(t.showing, { n: visible.length })}</span>{/if}
			{/if}
		</p>
		<div class="pf-tools">
			<label class="cpv-field pf-inline">
				<span>{t.sort}</span>
				<select bind:value={f.sort}>
					{#each SORTS as s (s)}<option value={s}>{t.sorts[s]}</option>{/each}
				</select>
			</label>
			<label class="cpv-field pf-inline">
				<span>{t.size}</span>
				<select bind:value={f.size}>
					{#each SIZES as s (s)}<option value={s}>{s === 'all' ? t.sizeAll : fmt(t.sizeN, { n: s })}</option>{/each}
				</select>
			</label>
			<div class="cpv-buttons">
				<button type="button" onclick={shuffle}>{t.shuffle}</button>
				<button type="button" onclick={() => setFilters(clearFilters(f))} disabled={activeFilterCount(f) === 0}>
					{t.clear}{activeFilterCount(f) ? ` (${activeFilterCount(f)})` : ''}
				</button>
			</div>
		</div>
	</div>

	{#if phase === 'loading'}
		<p class="pf-note">{t.loading}</p>
	{:else if phase === 'error'}
		<p class="cpv-error">{t.error}</p>
	{:else if results.length === 0}
		{#if emptyKind(f, listLog) === 'empty'}
			<EmptyState kind="empty" {lang} hint={t.emptyList[f.status as keyof typeof t.emptyList]} actionLabel={t.showAll} onaction={() => setFilters(clearFilters(f))} />
		{:else}
			<EmptyState kind="no-results" {lang} hint={t.empty} onaction={() => setFilters(clearFilters(f))} />
		{/if}
	{:else}
		<ol class="pf-list">
			{#each visible as item (item.id)}
				{@const status = statusOf(item, log)}
				{@const links = linksOf(item)}
				{@const primary = links[0]}
				<li class="pf-card" data-status={status || undefined}>
					<div class="pf-card-head">
						<h3 class="pf-title">
							<a href={item.href} target={primary?.external ? '_blank' : undefined} rel={primary?.external ? 'noopener' : undefined}
								>{item.title}{#if primary?.external}<svg class="pf-ext" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3h7v7M13 3 5 11" /></svg><span class="sr-only">{t.opensNewTab}</span>{/if}</a
							>
						</h3>
						<select
							class="pf-status"
							data-status={status || undefined}
							value={status}
							aria-label={fmt(t.markFor, { title: item.title })}
							onchange={(e) => mark(item, e.currentTarget.value)}
						>
							<option value="">{t.mark}</option>
							{#each STATUSES as s (s)}<option value={s}>{t.statuses[s]}</option>{/each}
						</select>
					</div>
					<div class="pf-meta">
						{#if item.difficulty}<span class="pf-diff" data-d={item.difficulty}>{diffLabel(item.difficulty)}</span>{/if}
						{#if item.kind !== 'external'}<span class="pf-kind">{t.kindsOne[item.kind]}</span>{/if}
						{#if item.stat?.avg !== undefined}<span class="pf-tag" title={t.statAvgTitle}>{fmt(t.statAvg, { avg: item.stat.avg })}</span>
						{:else if item.stat?.teams}<span class="pf-tag" title={t.statSolvedTitle}>{fmt(t.statSolved, { solved: item.stat.solved ?? 0, teams: item.stat.teams })}</span>{/if}
						{#if item.bucketGroup}<span class="pf-tag">{bucketLabel(item.bucketGroup === 'other' ? item.bucket : item.bucketGroup)}</span>{/if}
						<span class="pf-where">
							{#each crumbsOf(item) as c (c.slug)}
								<button type="button" class="pf-crumb" onclick={() => ((f.area = c.slug.split('/')[0]), (f.topic = c.slug))}
									>{areaLabel(c.slug.split('/')[0])} › {c.label}</button
								>
							{:else}
								<span class="pf-notopic" title={t.noTopicTitle}>{t.noTopic}</span>
							{/each}
							<span class="pf-dot">·</span>
							<span>{item.source}</span>
						</span>
						<div class="pf-links">
							{#each links.slice(1) as l (l.key)}
								<a href={l.href} target={l.external ? '_blank' : undefined} rel={l.external ? 'noopener' : undefined}
									>{t.links[l.key]}{#if l.external}<svg class="pf-ext" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3h7v7M13 3 5 11" /></svg>{/if}</a
								>
							{/each}
						</div>
					</div>
					{#if item.why}<p class="pf-why">{item.why}</p>{/if}
				</li>
			{/each}
		</ol>
		{#if remaining > 0}
			<div class="cpv-buttons pf-more">
				<button type="button" onclick={() => pages++}>{fmt(t.showMore, { k: Math.min(limit, remaining) })}</button>
			</div>
		{/if}
	{/if}
	{#if contestError}<p class="pf-note">{t.contestError}</p>{/if}
	<p class="pf-note">{storageOk && !memoryOnly ? t.savedLocal : t.noStorage}</p>
</div>

<style>
	.pf {
		--pf-border: var(--sl-color-hairline, var(--cp-viz-border));
		--pf-card: var(--sl-color-bg-nav, var(--sl-color-gray-6));
		display: grid;
		gap: 1rem;
		margin-block: 1.5rem;
		font-size: var(--sl-text-sm);
		color: var(--sl-color-text);
	}
	.pf :global(*) {
		box-sizing: border-box;
	}
	h2,
	h3,
	h4,
	p {
		margin: 0;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* ---------------------------------------------------------------- topic card */
	.pf-topic {
		display: grid;
		gap: 0.5rem;
		padding: 0.8rem 1rem;
		border: 1px solid var(--pf-border);
		border-inline-start: 3px solid var(--sl-color-accent);
		border-radius: var(--cp-radius);
		background: var(--pf-card);
	}
	.pf-topic-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.3rem 1rem;
	}
	.pf-topic-head h3 {
		font-size: var(--sl-text-lg);
		color: var(--sl-color-white);
	}
	.pf-topic-area {
		font-weight: 400;
		color: var(--sl-color-gray-2);
	}
	.pf-topic-summary {
		color: var(--sl-color-gray-1);
	}
	.pf-topic-counts {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.pf-topic-micro {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.pf-topic-more summary {
		cursor: pointer;
		font-weight: 600;
		color: var(--sl-color-text-accent);
	}
	.pf-topic-cols {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: 0.75rem 1.25rem;
		margin-top: 0.6rem;
	}
	.pf-topic-cols h4 {
		font-size: var(--sl-text-xs);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--sl-color-gray-2);
		margin-bottom: 0.3rem;
	}
	.pf-topic-cols ul {
		margin: 0;
		padding-inline-start: 1rem;
		display: grid;
		gap: 0.25rem;
	}
	.pf-topic-cols li {
		overflow-wrap: anywhere;
	}
	.pf-topic-cols .pf-kind {
		margin-inline-start: 0.35rem;
	}

	/* ---------------------------------------------------------------- quick start */
	.pf-quick-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.4rem 1rem;
		margin-bottom: 0.6rem;
	}
	.pf-quick-head h2 {
		font-size: var(--sl-text-xs);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--sl-color-gray-2);
		font-weight: 600;
	}
	.pf-progress {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
		color: var(--sl-color-gray-2);
		font-size: var(--sl-text-xs);
	}
	.pf-progress a {
		white-space: nowrap;
	}
	.pf-bar {
		display: inline-block;
		width: 6rem;
		height: 0.4rem;
		border-radius: 1rem;
		background: var(--sl-color-gray-5);
		overflow: hidden;
	}
	.pf-bar > span {
		display: block;
		height: 100%;
		min-width: 0.2rem;
		background: var(--cp-mark-done);
		border-radius: inherit;
	}
	.pf-presets {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11.5rem, 1fr));
		gap: 0.5rem;
	}
	.pf-preset {
		display: grid;
		gap: 0.2rem;
		text-align: start;
		padding: 0.6rem 0.75rem;
		border-radius: var(--cp-radius);
		border: 1px solid var(--pf-border);
		background: var(--pf-card);
		color: var(--sl-color-text);
		font: inherit;
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			background 0.15s ease;
	}
	.pf-preset:hover:not(:disabled) {
		border-color: var(--sl-color-accent);
	}
	.pf-preset[aria-pressed='true'] {
		background: var(--sl-color-accent-low);
		border-color: var(--sl-color-accent);
	}
	.pf-preset:focus-visible,
	.pf-crumb:focus-visible {
		outline: 2px solid var(--sl-color-accent);
		outline-offset: 2px;
	}
	.pf-preset-top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem;
	}
	.pf-preset-title {
		font-weight: 600;
		color: var(--sl-color-white);
	}
	.pf-preset-count {
		font-family: var(--sl-font-mono);
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
		background: var(--sl-color-gray-5);
		border-radius: 1rem;
		padding: 0 0.45rem;
	}
	.pf-preset[aria-pressed='true'] .pf-preset-count {
		background: var(--sl-color-accent);
		color: var(--sl-color-black);
	}
	.pf-preset-body {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
		line-height: 1.35;
	}
	.pf-preset[data-preset='attempted'] .pf-preset-title::before,
	.pf-preset[data-preset='todo'] .pf-preset-title::before,
	.pf-preset[data-preset='review'] .pf-preset-title::before {
		content: '';
		display: inline-block;
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 50%;
		margin-inline-end: 0.4rem;
		background: var(--pf-dot);
	}
	.pf-preset[data-preset='attempted'] {
		--pf-dot: var(--cp-viz-active);
	}
	.pf-preset[data-preset='todo'] {
		--pf-dot: var(--sl-color-accent);
	}
	.pf-preset[data-preset='review'] {
		--pf-dot: var(--cp-mark-done);
	}

	/* ---------------------------------------------------------------- filters */
	.pf-filters {
		display: grid;
		gap: 0.6rem;
		padding: 0.85rem;
		border: 1px solid var(--pf-border);
		border-radius: var(--cp-radius);
		background: var(--pf-card);
	}
	.pf-filters-toggle {
		display: none;
	}
	.pf-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10.5rem, 1fr));
		gap: 0.6rem;
	}
	.pf-filters select,
	.pf-filters input,
	.pf-tools select {
		width: 100%;
		min-width: 0;
		text-overflow: ellipsis;
	}
	.pf-filters input::placeholder {
		color: var(--sl-color-gray-3);
		opacity: 1;
	}
	.pf-filters select,
	.pf-filters input {
		border-color: var(--sl-color-gray-4);
	}
	.pf-filters select:disabled {
		opacity: 0.5;
	}
	.pf-search input {
		height: 2.4rem;
		font-size: var(--sl-text-base);
	}
	.pf :global(.cpv-field select:focus-visible),
	.pf :global(.cpv-field input:focus-visible),
	.pf-status:focus-visible {
		outline: 2px solid var(--sl-color-accent);
		outline-offset: 1px;
	}

	.pf-bar-row {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 0.6rem 1rem;
	}
	.pf-count {
		color: var(--sl-color-gray-2);
		align-self: center;
	}
	.pf-count strong {
		color: var(--sl-color-white);
	}
	.pf-tools {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.5rem;
	}
	.pf-inline select {
		width: auto;
		max-width: 11rem;
	}
	.pf-tools :global(button:disabled) {
		opacity: 0.5;
		cursor: default;
	}

	/* ---------------------------------------------------------------- cards */
	.pf-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	.pf-card {
		/* cards off screen cost no layout or paint ("All" lists thousands) */
		content-visibility: auto;
		contain-intrinsic-size: auto 6.5rem;
		display: grid;
		gap: 0.4rem;
		padding: 0.7rem 0.85rem;
		border: 1px solid var(--pf-border);
		border-inline-start: 3px solid var(--pf-accent, var(--pf-border));
		border-radius: var(--cp-radius);
		background: var(--pf-card);
	}
	.pf-card[data-status='todo'] {
		--pf-accent: var(--sl-color-accent);
	}
	.pf-card[data-status='attempted'] {
		--pf-accent: var(--cp-viz-active);
	}
	.pf-card[data-status='solved'] {
		--pf-accent: var(--cp-mark-done);
	}
	.pf-card[data-status='reviewed'] {
		--pf-accent: var(--cp-mark-candidate);
	}
	.pf-card-head {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 0.75rem;
	}
	.pf-title {
		font-size: var(--sl-text-base);
		font-weight: 600;
		line-height: 1.3;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.pf-title a {
		color: var(--sl-color-white);
		text-decoration: none;
	}
	.pf-title a:hover {
		color: var(--sl-color-text-accent);
		text-decoration: underline;
	}
	.pf-ext {
		width: 0.7em;
		height: 0.7em;
		margin-inline-start: 0.25em;
		vertical-align: 0.05em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		opacity: 0.7;
	}
	.pf-status {
		flex: none;
		height: 1.9rem;
		max-width: 8.5rem;
		border-radius: 1rem;
		border: 1px solid var(--pf-border);
		background: var(--sl-color-bg);
		color: var(--sl-color-gray-2);
		padding-inline: 0.6rem;
		font: inherit;
		font-size: var(--sl-text-xs);
		cursor: pointer;
		margin: 0;
	}
	.pf-status[data-status] {
		color: var(--sl-color-white);
		font-weight: 600;
		border-color: var(--pf-accent);
		background: color-mix(in srgb, var(--pf-accent) 16%, var(--sl-color-bg));
	}
	.pf-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem 0.5rem;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.pf-diff,
	.pf-kind,
	.pf-tag {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.05rem 0.5rem;
		border-radius: 1rem;
		line-height: 1.5;
		white-space: nowrap;
	}
	.pf-diff {
		--pf-d: var(--sl-color-gray-3);
		font-weight: 600;
		color: var(--sl-color-white);
		background: color-mix(in srgb, var(--pf-d) 18%, transparent);
		border: 1px solid color-mix(in srgb, var(--pf-d) 55%, transparent);
	}
	.pf-diff::before {
		content: '';
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 50%;
		background: var(--pf-d);
	}
	.pf-diff[data-d='easy'],
	.pf-diff[data-d='easy-medium'] {
		--pf-d: var(--cp-mark-done);
	}
	.pf-diff[data-d='medium'] {
		--pf-d: var(--sl-color-accent);
	}
	.pf-diff[data-d='medium-hard'],
	.pf-diff[data-d='hard'] {
		--pf-d: var(--cp-viz-active);
	}
	.pf-diff[data-d='very-hard'] {
		--pf-d: var(--cp-mark-bad);
	}
	.pf-diff[data-d='theory'] {
		--pf-d: var(--cp-mark-candidate);
	}
	.pf-kind,
	.pf-tag {
		border: 1px solid var(--sl-color-gray-5);
	}
	.pf-kind {
		color: var(--sl-color-accent-high);
		border-color: color-mix(in srgb, var(--sl-color-accent) 50%, transparent);
	}
	.pf-where {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		min-width: 0;
	}
	.pf-crumb {
		all: unset;
		cursor: pointer;
		color: var(--sl-color-gray-2);
		border-bottom: 1px dotted currentColor;
	}
	.pf-crumb:hover {
		color: var(--sl-color-accent-high);
	}
	.pf-dot {
		opacity: 0.6;
	}
	.pf-notopic {
		color: var(--sl-color-gray-3);
		font-style: italic;
	}
	.pf-why {
		color: var(--sl-color-gray-2);
		font-size: var(--sl-text-xs);
		line-height: 1.45;
	}
	.pf-links {
		margin-inline-start: auto;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem 1rem;
		font-size: var(--sl-text-xs);
	}
	.pf-links:empty {
		display: none;
	}
	.pf-links a {
		color: var(--sl-color-text-accent);
		text-decoration: none;
		font-weight: 500;
	}
	.pf-links a:hover {
		text-decoration: underline;
	}
	.pf-more {
		justify-content: center;
	}
	.pf-note {
		color: var(--sl-color-gray-3);
		font-size: var(--sl-text-xs);
	}

	@media (max-width: 50rem) {
		.pf-filters {
			order: -1;
		}
	}
	@media (max-width: 40rem) {
		.pf-presets {
			grid-template-columns: 1fr 1fr;
		}
		.pf-preset-body {
			display: none;
		}
		.pf-links {
			margin-inline-start: 0;
			flex-basis: 100%;
		}
		.pf-grid {
			grid-template-columns: 1fr 1fr;
		}
		.pf-grid.pf-folded {
			display: none;
		}
		.pf-filters-toggle {
			display: flex;
			justify-content: space-between;
			align-items: center;
			min-height: 2.75rem;
			padding: 0 0.85rem;
			font: inherit;
			font-weight: 600;
			color: var(--sl-color-white);
			background: transparent;
			border: 1px solid var(--pf-border);
			border-radius: var(--cp-radius);
			cursor: pointer;
		}
		.pf-tools {
			width: 100%;
		}
		.pf-inline {
			flex: 1 1 8rem;
		}
		.pf-inline select {
			width: 100%;
			max-width: none;
		}
	}
</style>
