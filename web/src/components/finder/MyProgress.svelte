<script lang="ts">
	/**
	 * "Your Status" block of the Problem Finder page: what the reader has done, the ladders to continue, and buttons to
	 * save the marks to a file, load such a file and clear them. Everything stays on the reader's device. The problem
	 * lists load only when there is something to show; the Finder on the same page shares them (load.ts).
	 */
	import FieldError from '../viz/kit/FieldError.svelte';
	import { onMount } from 'svelte';
	import terms from '../../lib/site-terms.json';
	import type { TopicLadder } from '../../lib/topic-ladders';
	import { BELT_COLOR, BELT_NAME, type Tier } from '../visual/progress-belt/belt';
	import { docHref, logCounts, type Item, type Lang } from './finder';
	import { loadItems, loadTopics } from './load';
	import { ladderProgress, learnedByLevel, type LadderProgress } from './my-progress';
	import {
		LEARNED_KEY,
		LOG_KEY,
		PROGRESS_EVENT,
		mergeLearned,
		mergeLog,
		parseLearned,
		parseLog,
		parseProgressFile,
		progressFile,
		type LearnedLog,
		type StatusLog,
	} from './progress';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const TEXT = {
		en: {
			label: 'My progress',
			none: 'No marks in this browser yet. Tick **Done** next to a problem on a topic page, choose a status in the list above, or load a saved file.',
			loading: 'Loading your progress…',
			error: 'Could not load the problem lists. Your marks are safe; reload the page to see them here.',
			solved: (n: number) => `${n} ${n === 1 ? 'problem' : 'problems'} solved`,
			attempted: (n: number) => `${n} attempted`,
			todo: (n: number) => `${n} to do`,
			learned: (n: number) => `${n} ${n === 1 ? 'page' : 'pages'} learned`,
			finished: (n: number) => `${n} ${n === 1 ? 'ladder' : 'ladders'} finished`,
			next: 'Continue a ladder',
			more: (n: number) => `${n} more started ${n === 1 ? 'ladder' : 'ladders'}`,
			tiers: terms.tiers.en as Record<Tier, string>,
			levels: 'Pages learned',
			level: (l: number, a: number, b: number) => `Level ${l}: ${a} of ${b}`,
			save: 'Download marks',
			load: 'Load a file',
			clear: 'Clear all marks',
			hint: 'Your marks are only in this browser. Download them to keep a copy or to move them to another device. Loading a file adds its marks to yours and never removes one.',
			loaded: (p: number, l: number) => `File loaded. New in this browser: ${p} ${p === 1 ? 'problem' : 'problems'}, ${l} ${l === 1 ? 'page' : 'pages'}.`,
			badFile: 'This is not a progress file from this site. Nothing changed.',
			noStorage: 'The browser did not save the marks: its storage is blocked or full.',
			confirm: (p: number, l: number) => `Clear all marks in this browser (${p} ${p === 1 ? 'problem' : 'problems'}, ${l} ${l === 1 ? 'page' : 'pages'})? You cannot undo this. Download them first if you may need them.`,
			cleared: 'All marks are cleared.',
			anchor: 'practice-ladder',
		},
		vi: {
			label: 'Tiến độ của tôi',
			none: 'Trình duyệt này chưa có dấu nào. Bạn tích ô **Đã làm** cạnh một bài ở trang chủ đề, chọn trạng thái trong danh sách ở trên, hoặc mở một tệp đã lưu.',
			loading: 'Đang tải tiến độ của bạn…',
			error: 'Không tải được danh sách bài. Các dấu của bạn vẫn còn; bạn tải lại trang để xem.',
			solved: (n: number) => `đã giải ${n} bài`,
			attempted: (n: number) => `${n} bài đang làm`,
			todo: (n: number) => `${n} bài cần làm`,
			learned: (n: number) => `đã học ${n} trang`,
			finished: (n: number) => `xong ${n} thang bài`,
			next: 'Làm tiếp thang bài',
			more: (n: number) => `${n} thang bài khác đã bắt đầu`,
			tiers: terms.tiers.vi as Record<Tier, string>,
			levels: 'Trang đã học',
			level: (l: number, a: number, b: number) => `Level ${l}: ${a} / ${b}`,
			save: 'Tải các dấu về máy',
			load: 'Mở tệp đã lưu',
			clear: 'Xóa mọi dấu',
			hint: 'Các dấu chỉ nằm trong trình duyệt này. Bạn tải về để giữ một bản sao hoặc chuyển sang thiết bị khác. Khi mở tệp, các dấu trong tệp được thêm vào và không dấu nào bị mất.',
			loaded: (p: number, l: number) => `Đã mở tệp. Mới có thêm trong trình duyệt này: ${p} bài, ${l} trang.`,
			badFile: 'Đây không phải tệp tiến độ của trang này. Không có gì thay đổi.',
			noStorage: 'Trình duyệt không lưu được các dấu: bộ nhớ bị chặn hoặc đã đầy.',
			confirm: (p: number, l: number) => `Xóa mọi dấu trong trình duyệt này (${p} bài, ${l} trang)? Bạn không thể hoàn tác. Hãy tải về trước nếu bạn có thể cần lại.`,
			cleared: 'Đã xóa mọi dấu.',
			anchor: 'thang-bài',
		},
	};
	const T = $derived(TEXT[lang]);
	const SHOWN = 5;

	let log = $state.raw<StatusLog>({});
	let learned = $state.raw<LearnedLog>({});
	let items = $state.raw<Item[]>([]);
	let topics = $state.raw<TopicLadder[]>([]);
	let phase = $state<'start' | 'loading' | 'ready' | 'error'>('start');
	let message = $state('');
	let fileInput: HTMLInputElement | undefined;

	const pages = $derived(Object.keys(learned).length);
	const any = $derived(Object.keys(log).length + pages > 0);
	const counts = $derived(logCounts(log, items));
	const solved = $derived(counts.solved + counts.reviewed);
	const marked = $derived(solved + counts.attempted + counts.todo);
	const ladders = $derived(ladderProgress(topics, items, log));
	const levels = $derived(learnedByLevel(topics, learned));

	function read() {
		try {
			log = parseLog(localStorage.getItem(LOG_KEY));
			learned = parseLearned(localStorage.getItem(LEARNED_KEY));
		} catch {
			/* storage blocked: the block stays empty */
		}
		if (any) load().catch(() => {});
	}
	async function load() {
		if (phase === 'ready') return;
		phase = 'loading';
		try {
			const [data, list] = await Promise.all([loadItems(lang), loadTopics()]);
			items = data.items;
			topics = list;
			phase = 'ready';
		} catch (e) {
			phase = 'error';
			throw e;
		}
	}
	onMount(() => {
		read();
		const onStorage = (e: StorageEvent) => {
			if (e.key === LOG_KEY || e.key === LEARNED_KEY || e.key === null) read();
		};
		const onVisible = () => document.visibilityState === 'visible' && read();
		window.addEventListener('storage', onStorage);
		window.addEventListener('pageshow', onVisible);
		window.addEventListener(PROGRESS_EVENT, read);
		document.addEventListener('visibilitychange', onVisible);
		return () => {
			window.removeEventListener('storage', onStorage);
			window.removeEventListener('pageshow', onVisible);
			window.removeEventListener(PROGRESS_EVENT, read);
			document.removeEventListener('visibilitychange', onVisible);
		};
	});

	function saveFile() {
		read();
		const date = new Date().toISOString().slice(0, 10);
		const url = URL.createObjectURL(new Blob([progressFile(log, learned, date)], { type: 'application/json' }));
		const a = document.createElement('a');
		a.href = url;
		a.download = `cp-progress-${date}.json`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 10_000);
	}

	async function loadFile() {
		const file = fileInput?.files?.[0];
		if (!file) return;
		const data = file.size < 20_000_000 ? parseProgressFile(await file.text().catch(() => '')) : undefined;
		fileInput!.value = ''; // the same file can be chosen again
		if (!data) {
			message = T.badFile;
			return;
		}
		read();
		await load().catch(() => {}); // only the count of the message needs the lists
		const before = [marked, pages];
		try {
			localStorage.setItem(LOG_KEY, JSON.stringify(mergeLog(log, data.log)));
			localStorage.setItem(LEARNED_KEY, JSON.stringify(mergeLearned(learned, data.learned)));
		} catch {
			message = T.noStorage;
			return;
		}
		window.dispatchEvent(new Event(PROGRESS_EVENT)); // read() runs here too
		message = items.length ? T.loaded(marked - before[0], pages - before[1]) : T.error;
	}

	function clearAll() {
		if (!window.confirm(T.confirm(marked, pages))) return;
		try {
			localStorage.removeItem(LOG_KEY);
			localStorage.removeItem(LEARNED_KEY);
		} catch {
			message = T.noStorage;
			return;
		}
		window.dispatchEvent(new Event(PROGRESS_EVENT));
		message = T.cleared;
	}
	const strong = (text: string) => text.split('**');
</script>

{#snippet ladder(l: LadderProgress)}
	<li>
		<a href={`${docHref(l.topic.route, import.meta.env.BASE_URL, lang)}#${T.anchor}`}>{l.topic[lang]}</a>
		<span class="mp-belt"
			><span class="mp-dot" style={`background:${BELT_COLOR[l.belt.belt].fill};border-color:${BELT_COLOR[l.belt.belt].edge}`} aria-hidden="true"
			></span>{BELT_NAME[lang][l.belt.belt]}</span
		>
		<span class="mp-tiers">{l.belt.tiers.filter((t) => t.total > 0).map((t) => `${T.tiers[t.tier]} ${t.solved}/${t.total}`).join(' · ')}</span>
	</li>
{/snippet}

<section class="mp not-content" aria-label={T.label}>
	{#if !any}
		<p>{#each strong(T.none) as part, i}{#if i % 2}<strong>{part}</strong>{:else}{part}{/if}{/each}</p>
	{:else if phase === 'error'}
		<FieldError>{T.error}</FieldError>
	{:else if phase !== 'ready'}
		<p>{T.loading}</p>
	{:else}
		<p class="mp-sum">
			<strong>{T.solved(solved)}</strong>
			{#if counts.attempted}<span>· {T.attempted(counts.attempted)}</span>{/if}
			{#if counts.todo}<span>· {T.todo(counts.todo)}</span>{/if}
			{#if pages}<span>· {T.learned(pages)}</span>{/if}
			{#if ladders.finished.length}<span>· {T.finished(ladders.finished.length)}</span>{/if}
		</p>
		{#if ladders.started.length}
			<h3>{T.next}</h3>
			<ul>
				{#each ladders.started.slice(0, SHOWN) as l (l.topic.route)}{@render ladder(l)}{/each}
			</ul>
			{#if ladders.started.length > SHOWN}
				<details>
					<summary>{T.more(ladders.started.length - SHOWN)}</summary>
					<ul>
						{#each ladders.started.slice(SHOWN) as l (l.topic.route)}{@render ladder(l)}{/each}
					</ul>
				</details>
			{/if}
		{/if}
		{#if levels.length}
			<h3>{T.levels}</h3>
			<p>{levels.map((l) => T.level(l.level, l.learned, l.total)).join(' · ')}</p>
		{/if}
	{/if}
	<div class="cpv-buttons">
		<button type="button" onclick={saveFile} disabled={!any}>{T.save}</button>
		<button type="button" onclick={() => fileInput?.click()}>{T.load}</button>
		<button type="button" onclick={clearAll} disabled={!any}>{T.clear}</button>
		<input bind:this={fileInput} type="file" accept=".json,application/json" onchange={loadFile} aria-label={T.load} hidden />
	</div>
	<p class="mp-msg" aria-live="polite">{message}</p>
	<p class="mp-hint">{T.hint}</p>
</section>

<style>
	.mp {
		display: grid;
		gap: 0.6rem;
		margin-block: 1rem;
		padding: 0.85rem 1rem;
		border: 1px solid var(--sl-color-hairline, var(--cp-viz-border));
		border-radius: var(--cp-radius);
		background: var(--sl-color-bg-nav, var(--sl-color-gray-6));
		font-size: var(--sl-text-sm);
		color: var(--sl-color-text);
	}
	p,
	h3,
	ul {
		margin: 0;
	}
	.mp-sum strong {
		display: inline-block; /* ::first-letter needs a block */
		color: var(--sl-color-white);
	}
	.mp-sum strong::first-letter {
		text-transform: uppercase;
	}
	h3 {
		font-size: var(--sl-text-xs);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--sl-color-gray-2);
	}
	ul {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.4rem;
	}
	details ul {
		margin-top: 0.4rem;
	}
	summary {
		cursor: pointer;
		color: var(--sl-color-text-accent);
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.1rem 0.8rem;
	}
	li a {
		font-weight: 600;
		color: var(--sl-color-text-accent);
	}
	.mp-belt,
	.mp-tiers {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.mp-dot {
		display: inline-block;
		width: 0.7rem;
		height: 0.7rem;
		margin-inline-end: 0.3rem;
		vertical-align: -0.08rem;
		border: 1.5px solid;
		border-radius: 50%;
	}
	.mp .cpv-buttons {
		display: flex;
		flex-wrap: wrap;
	}
	.mp button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.mp-msg {
		font-weight: 600;
	}
	.mp-msg:empty {
		display: none;
	}
	.mp-hint {
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
</style>
