<script lang="ts">
	import { onMount } from 'svelte';
	import FieldError from '../kit/FieldError.svelte';
	import Player from '../kit/Player.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/strings/suffix-tree.cpp?raw';
	import { EXAMPLE_PATTERN, EXAMPLE_TEXT, extractCode, messages, pointString, run, validPattern, validText, type StState } from './ukkonen';
	import { drawTree, pointMarks, type DrawOptions } from './figures';
	import { decodeText, shareUrl } from '../kit/stepper/hash';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const ui = {
		en: {
			text: 'Text (a-z, 1 to 12 letters)',
			pattern: 'Pattern to look up (a-z, 1 to 12)',
			strip: 'Text with the terminator',
			tree: 'Suffix tree',
			ap: 'Active point',
			apNode: 'at node',
			apEdge: 'inside the edge into node',
			chars: 'characters down',
			query: 'Pattern',
			matched: 'matched',
			created: 'new node / leaf',
			apMark: 'active point',
			walk: 'walked by the query',
			found: 'node just below the end of the pattern',
			fail: 'mismatch',
			note: 'Edge labels are pieces of the text. [k] under a leaf: its suffix starts at k. Dashed arrows: suffix links. A leaf edge always runs to the end of what has been read (open end).',
		},
		vi: {
			text: 'Văn bản (a-z, 1 đến 12 chữ)',
			pattern: 'Mẫu cần tìm (a-z, 1 đến 12)',
			strip: 'Văn bản kèm ký tự kết thúc',
			tree: 'Cây hậu tố',
			ap: 'Điểm hoạt động',
			apNode: 'tại nút',
			apEdge: 'giữa cạnh vào nút',
			chars: 'ký tự tính từ đầu cạnh',
			query: 'Mẫu',
			matched: 'đã khớp',
			created: 'nút / lá mới',
			apMark: 'điểm hoạt động',
			walk: 'truy vấn đi qua',
			found: 'nút ngay dưới điểm kết thúc của mẫu',
			fail: 'không khớp',
			note: 'Nhãn cạnh là các đoạn của văn bản. [k] dưới một lá: hậu tố của nó bắt đầu tại k. Mũi tên nét đứt: liên kết hậu tố. Cạnh lá luôn chạy tới cuối phần đã đọc (đầu mở).',
		},
	};
	const text = $derived(ui[lang]);
	const code = extractCode(template);
	const HASH_KEY = '#st=';

	let word = $state(EXAMPLE_TEXT);
	let pattern = $state(EXAMPLE_PATTERN);
	let wordInput = $state(EXAMPLE_TEXT);
	let patternInput = $state(EXAMPLE_PATTERN);
	const ERROR: Record<Lang, string> = {
		en: 'The text and the pattern must each have 1 to 12 lowercase letters a–z, for example banana and ana.',
		vi: 'Văn bản và mẫu đều phải có 1 đến 12 chữ thường a–z, ví dụ banana và ana.',
	};
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const steps = $derived(collect(run(word, pattern, code)));

	const EXAMPLES: [string, string][] = [
		['aybabtu', 'bab'],
		['banana', 'ana'],
		['mississippi', 'ssi'],
		['abcabxabcd', 'abx'],
		['aaaa', 'aa'],
		['abaa', 'ba'],
	];
	function apply() {
		if (!validText(wordInput) || !validPattern(patternInput)) {
			inputError = true;
			return;
		}
		inputError = false;
		word = wordInput;
		pattern = patternInput;
	}
	function set(w: string, p: string) {
		word = wordInput = w;
		pattern = patternInput = p;
		inputError = false;
	}
	function randomize() {
		const [w, p] = EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)];
		set(w, p);
	}
	async function share() {
		const url = shareUrl(`${HASH_KEY}${word}~${pattern}~${currentIndex}`);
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
		const [w, p, k] = decodeText(location.hash.slice(HASH_KEY.length)).split('~');
		if (!validText(w ?? '') || !validPattern(p ?? '')) return;
		set(w, p);
		startIndex = Math.max(0, Number(k) || 0);
	});

	function options(s: StState): DrawOptions {
		if (s.phase === 'query') {
			const edgeMarks: Record<number, Mark> = {};
			const marks: Record<number, Mark> = {};
			s.path.forEach((v, k) => {
				const last = k === s.path.length - 1;
				edgeMarks[v] = last && s.failed ? 'bad' : 'visited';
			});
			if (s.found >= 0) marks[s.found] = 'done';
			return { marks, edgeMarks };
		}
		if (s.phase === 'done') return { links: true };
		const pm = pointMarks(s);
		const marks: Record<number, Mark> = { ...pm.marks };
		for (const v of s.created) marks[v] = 'active';
		return { marks, edgeMarks: pm.edgeMarks, links: true, hotLink: s.linkStep };
	}
	function stripMarks(s: StState) {
		const marks: Record<number, Mark> = {};
		for (let i = 0; i < s.s.length; i++) marks[i] = s.phase !== 'build' ? 'visited' : i < s.end - 1 ? 'visited' : i === s.end - 1 ? 'active' : 'muted';
		return marks;
	}
	function apText(s: StState) {
		const str = `"${pointString(s.nodes, s.s, s.ptr)}"`;
		const v = s.ptr.v;
		const len = v === 0 ? 0 : Math.min(s.nodes[v].r, s.end) - s.nodes[v].l;
		if (v === 0 || s.ptr.pos >= len) return `${str} (${text.apNode} ${v})`;
		return `${str} (${text.apEdge} ${v}, ${s.ptr.pos} ${text.chars})`;
	}
</script>

<Player shareKey={HASH_KEY.slice(1, -1)} {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field">
			<span>{text.text}</span>
			<input type="text" bind:value={wordInput} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} size="12" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field">
			<span>{text.pattern}</span>
			<input type="text" bind:value={patternInput} aria-invalid={inputError} aria-describedby={inputError ? `${uid}-error` : undefined} size="10" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => set(EXAMPLE_TEXT, EXAMPLE_PATTERN)}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<FieldError id={`${uid}-error`}>{ERROR[lang]}</FieldError>{/if}
	{/snippet}

	{#snippet visual(s: StState)}
		{@const g = drawTree(s, options(s))}
		<div class="cpv-stack">
			<div class="strip">
				<ArrayStrip title={text.strip} values={s.s.split('')} marks={stripMarks(s)} indexBase={0} cellWidth={30} />
			</div>
			<TreeView title={text.tree} nodes={g.nodes} extraEdges={g.extraEdges} directed nodeWidth={34} slotGap={44} levelHeight={70} minScale={0.6} />
			<p class="info">
				{#if s.phase === 'query'}
					<strong>{text.query}:</strong> "{s.pattern}", {text.matched} {s.matched}
				{:else}
					<strong>{text.ap}:</strong> {apText(s)}
				{/if}
			</p>
			<div>
				<Legend
					{lang}
					items={[
						{ mark: 'active', label: text.created },
						{ mark: 'candidate', label: text.apMark },
						{ mark: 'visited', label: text.walk },
						{ mark: 'done', label: text.found },
						{ mark: 'bad', label: text.fail },
					]}
				/>
				<p class="note">{text.note}</p>
			</div>
		</div>
	{/snippet}
</Player>

<style>
	.strip {
		max-width: 26rem;
	}
	.info {
		margin: 0;
		font-size: var(--sl-text-sm);
		font-family: var(--sl-font-mono, monospace);
	}
	.note {
		margin: 0.35rem 0 0;
		color: var(--sl-color-gray-2);
		font-size: var(--sl-text-xs);
	}
</style>
