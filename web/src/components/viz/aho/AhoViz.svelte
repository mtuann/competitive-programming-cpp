<script lang="ts">
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
		import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/strings/aho-corasick.cpp?raw';
	import { EXAMPLE_PATTERNS, EXAMPLE_TEXT, codeFor, messages, parseInput, run, trieSize, type AhoState } from './aho';
	import { bracketOf, links, textMarks, treeNodes } from './aho-draw';
	import { decodeText, shareUrl } from '../kit/stepper/hash';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const ui = {
		en: {
			patterns: 'Patterns (lowercase, comma-separated, ≤ 6 words of ≤ 6 letters)',
			text: 'Text (≤ 12 letters)',
			trie: 'Trie of the patterns',
			textTitle: 'Text',
			root: 'root',
			phases: ['Insert words', 'Build failure links', 'Scan the text'],
			matches: 'Matches',
			none: 'none yet',
			legActive: 'current node',
			legPath: 'link chain followed',
			legQueue: 'in the BFS queue',
			legDone: 'pattern found',
			legWordEnd: 'end of the inserted word',
			legScan: 'already read · link chain walked',
			legWordPath: 'path of the word',
			dashed: 'Dashed arrow = failure link (to the longest proper suffix in the trie); green arrow = output link (to the next pattern end on that chain). Links to the root are hidden unless in use.',
		},
		vi: {
			patterns: 'Các mẫu (chữ thường, cách nhau bởi dấu phẩy, ≤ 6 từ, mỗi từ ≤ 6 chữ)',
			text: 'Văn bản (≤ 12 chữ)',
			trie: 'Cây tiền tố (trie) của các mẫu',
			textTitle: 'Văn bản',
			root: 'gốc',
			phases: ['Chèn các từ', 'Dựng liên kết thất bại', 'Quét văn bản'],
			matches: 'Kết quả khớp',
			none: 'chưa có',
			legActive: 'nút đang xét',
			legPath: 'chuỗi link đã đi qua',
			legQueue: 'trong hàng đợi BFS',
			legDone: 'tìm thấy mẫu',
			legWordEnd: 'cuối từ vừa chèn',
			legScan: 'đã đọc · chuỗi link vừa đi',
			legWordPath: 'đường đi của từ',
			dashed: 'Mũi tên nét đứt = liên kết thất bại (tới hậu tố thực sự dài nhất có trong trie); mũi tên xanh lá = liên kết kết quả (tới nút cuối mẫu kế tiếp trên chuỗi đó). Link về gốc chỉ hiện khi đang dùng.',
		},
	};
	const text = $derived(ui[lang]);
	const code = codeFor(template);
	const HASH_KEY = '#aho=';

	let patterns = $state([...EXAMPLE_PATTERNS]);
	let haystack = $state(EXAMPLE_TEXT);
	let patternsText = $state(EXAMPLE_PATTERNS.join(', '));
	let textInput = $state(EXAMPLE_TEXT);
	const ERROR: Record<Lang, string> = {
		en: 'Use letters a–z only: 1 to 6 patterns of 1 to 6 letters (at most 18 trie nodes in total) and a text of 1 to 12 letters. Example: he, she, his and ushers.',
		vi: 'Chỉ dùng chữ a–z: 1 đến 6 mẫu, mỗi mẫu 1 đến 6 chữ (trie có tối đa 18 nút), và văn bản 1 đến 12 chữ. Ví dụ: he, she, his và ushers.',
	};
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const steps = $derived(collect(run(patterns, haystack, code)));

	function apply() {
		const parsed = parseInput(patternsText, textInput);
		if (!parsed) {
			inputError = true;
			return;
		}
		inputError = false;
		patterns = parsed.patterns;
		haystack = parsed.text;
		patternsText = parsed.patterns.join(', ');
		textInput = parsed.text;
	}
	function randomize() {
		const alpha = Math.random() < 0.5 ? 'ab' : 'abc';
		const pick = () => alpha[Math.floor(Math.random() * alpha.length)];
		const word = (min: number, max: number) =>
			Array.from({ length: min + Math.floor(Math.random() * (max - min + 1)) }, pick).join('');
		let ps: string[] = [];
		do {
			ps = [...new Set(Array.from({ length: 3 + Math.floor(Math.random() * 2) }, () => word(1, 4)))];
		} while (ps.length < 2 || trieSize(ps) > 14);
		patterns = ps;
		// plant a couple of patterns in the text so the scan finds something
		let t = '';
		while (t.length < 9) t += Math.random() < 0.5 ? ps[Math.floor(Math.random() * ps.length)] : pick();
		haystack = t.slice(0, 12);
		patternsText = ps.join(', ');
		textInput = haystack;
		inputError = false;
	}
	function example() {
		patterns = [...EXAMPLE_PATTERNS];
		haystack = EXAMPLE_TEXT;
		patternsText = patterns.join(', ');
		textInput = haystack;
		inputError = false;
	}

	function encode(index: number) {
		return `${HASH_KEY}${patterns.join('.')}~${haystack}~${index}`;
	}
	async function share() {
		const url = shareUrl(encode(currentIndex));
		history.replaceState(null, '', url);
		try {
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			/* clipboard may be unavailable; the URL bar still has the link */
		}
	}

	onMount(() => {
		if (!location.hash.startsWith(HASH_KEY)) return;
		const [p, t, k] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		const parsed = parseInput((p ?? '').split('.').join(','), t ?? '');
		if (!parsed) return;
		patterns = parsed.patterns;
		haystack = parsed.text;
		patternsText = parsed.patterns.join(', ');
		textInput = parsed.text;
		startIndex = Math.max(0, Number(k) || 0);
	});

	const phaseIndex = (s: AhoState) => (s.phase === 'insert' ? 0 : s.phase === 'build' ? 1 : 2);
	const draw = $derived({ root: text.root });
</script>

<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.patterns}</span>
			<input type="text" bind:value={patternsText} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field">
			<span>{text.text}</span>
			<input type="text" bind:value={textInput} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} size="12" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{ERROR[lang]}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: AhoState)}
		<div class="cpv-stack">
			<ol class="phases">
				{#each text.phases as name, k (k)}
					<li class:now={phaseIndex(s) === k && s.phase !== 'done'} class:past={phaseIndex(s) > k || s.phase === 'done'}>
						<span class="num">{k + 1}</span>{name}
					</li>
				{/each}
			</ol>
			<div class="tree">
				<TreeView title={text.trie} nodes={treeNodes(s, draw)} extraEdges={links(s, draw)} />
			</div>
			{#if s.phase === 'search' || s.phase === 'done'}
				<div class="cpv-row scan">
					<div class="strip">
						<ArrayStrip
							title={text.textTitle}
							values={s.text.split('')}
							marks={textMarks(s)}
							pointers={s.pos >= 0 && s.pos < s.text.length ? [{ at: s.pos, label: 'i' }] : []}
							bracket={bracketOf(s)}
							cellWidth={34}
						/>
					</div>
					<div class="matches">
						<div class="mtitle">{text.matches} ({s.matches.length})</div>
						{#if s.matches.length}
							<ul>
								{#each s.matches as m, k (k)}
									<li class:fresh={s.reported.length > 0 && m.end === s.pos}>
										<b>{m.word}</b> <span>[{m.start}..{m.end}]</span>
									</li>
								{/each}
							</ul>
						{:else}
							<p class="none">{text.none}</p>
						{/if}
					</div>
				</div>
			{/if}
			<div>
				<Legend
					{lang}
					items={s.phase === 'insert'
						? [
								{ mark: 'active', label: text.legWordEnd },
								{ mark: 'visited', label: text.legWordPath },
							]
						: s.phase === 'build'
							? [
									{ mark: 'active', label: text.legActive },
									{ mark: 'visited', label: text.legPath },
									{ mark: 'candidate', label: text.legQueue },
									{ mark: 'done', label: text.legDone },
								]
							: [
									{ mark: 'active', label: text.legActive },
									{ mark: 'visited', label: text.legScan },
									{ mark: 'done', label: text.legDone },
								]}
				/>
				{#if s.phase !== 'insert'}<p class="note">{text.dashed}</p>{/if}
			</div>
		</div>
	{/snippet}
</Player>

<style>
	.phases {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem 0.5rem;
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: var(--sl-text-xs);
	}
	.phases li {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0;
		padding: 0.2rem 0.65rem 0.2rem 0.25rem;
		border-radius: var(--cp-pill);
		border: 1px solid var(--cp-viz-border);
		color: var(--sl-color-gray-2);
	}
	.phases .num {
		display: inline-grid;
		place-items: center;
		width: 1.3rem;
		height: 1.3rem;
		border-radius: 50%;
		background: var(--cp-viz-cell);
		font-weight: 700;
	}
	.phases li.past {
		color: var(--sl-color-gray-2);
	}
	.phases li.past .num {
		background: var(--cp-mark-done);
		color: var(--cp-mark-done-text);
	}
	.phases li.now {
		color: var(--sl-color-text);
		border-color: var(--cp-viz-active);
		font-weight: 600;
	}
	.phases li.now .num {
		background: var(--cp-viz-active);
		color: var(--cp-viz-active-text);
	}
	.tree {
		display: flex;
		justify-content: center;
	}
	.tree > :global(svg) {
		max-height: 24rem;
	}
	.scan {
		align-items: flex-start;
	}
	.strip {
		flex: 1 1 18rem;
		min-width: 0;
	}
	.matches {
		flex: 0 1 12rem;
		font-size: var(--sl-text-xs);
	}
	.mtitle {
		color: var(--sl-color-gray-2);
		text-transform: uppercase;
		letter-spacing: 0.04em;
		font-size: 11px;
		margin-bottom: 0.3rem;
	}
	.matches ul {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.matches li {
		margin: 0;
		padding: 0.15rem 0.5rem;
		border-radius: 0.4rem;
		border: 1px solid var(--cp-viz-border);
		background: var(--sl-color-bg);
	}
	.matches li.fresh {
		background: var(--cp-mark-done);
		border-color: var(--cp-mark-done);
		color: var(--cp-mark-done-text);
	}
	.matches b {
		font-family: var(--sl-font-mono);
	}
	.matches li span {
		opacity: 0.75;
	}
	.none,
	.note {
		margin: 0;
		color: var(--sl-color-gray-2);
		font-size: var(--sl-text-xs);
	}
	.note {
		margin-top: 0.35rem;
	}
</style>
