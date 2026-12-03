/**
 * Static figures and numbers of the Trie page (EN and VI import the same functions). The overview is a
 * TreeView built from the engine's TrieModel; the step figures are steps of the page's two demos
 * (demos.ts), picked by message; NUMBERS holds every number "How Far It Scales" prints. figures.test.ts
 * asserts all of them. Convention: 0-based std::string, node 0 = root (the empty prefix).
 */
import { collect, type Lang } from '../kit/types';
import type { Mark } from '../kit/marks';
import { TrieModel } from '../engines/strings/types';
import { DICT, QUERIES, SAMPLE_S, triePageDemo, wordCombDemo } from './demos';

/* ------------------------------------------------------------------ overview */

/** The overview dictionary: shared prefixes are stored once; count_prefix("ap") = pass_count = 3. */
export const OVERVIEW_WORDS = ['apple', 'apply', 'apt', 'bat'];
export const OVERVIEW_QUERY = 'ap';

const OT = {
	en: {
		title: 'Trie of apple, apply, apt, bat: one node per distinct prefix',
		caption: 'Each box is a prefix (node 0 = the root, the empty prefix); p = pass_count, e = end_count. The walk for "ap" stops at a node with p = 3.',
		path: 'walk of the query "ap"',
		answer: 'node "ap": 3 words pass through',
		word: 'a stored word ends here (e > 0)',
	},
	vi: {
		title: 'Trie của apple, apply, apt, bat: mỗi tiền tố khác nhau là một nút',
		caption: 'Mỗi ô là một tiền tố (nút 0 = gốc, tiền tố rỗng); p = pass_count, e = end_count. Đường đi của "ap" dừng ở nút có p = 3.',
		path: 'đường đi của truy vấn "ap"',
		answer: 'nút "ap": 3 từ đi qua',
		word: 'có từ kết thúc ở đây (e > 0)',
	},
} as const;

export function overviewTrie(words = OVERVIEW_WORDS) {
	const t = new TrieModel();
	for (const w of words) t.insert(w);
	return t;
}

export function overview(lang: Lang) {
	const t = overviewTrie();
	const q = t.find(OVERVIEW_QUERY);
	const path = new Set<number>();
	for (let k = 0; k <= OVERVIEW_QUERY.length; k += 1) path.add(t.find(OVERVIEW_QUERY.slice(0, k)));
	const nodes = t.nodes.map((x) => {
		const mark: Mark | undefined = x.id === q ? 'done' : path.has(x.id) ? 'visited' : x.end > 0 ? 'candidate' : undefined;
		return {
			id: x.id,
			parent: x.parent,
			label: x.parent === null ? '""' : t.word(x.id),
			sub: `p${x.pass} e${x.end}`,
			edgeLabel: x.parent === null ? undefined : x.ch,
			mark,
			edgeMark: path.has(x.id) && x.parent !== null ? ('visited' as Mark) : undefined,
		};
	});
	const o = OT[lang];
	return {
		tree: { nodes, title: o.title, caption: o.caption, nodeWidth: 50, slotGap: 8, levelHeight: 60 },
		legend: [
			{ mark: 'visited' as Mark, label: o.path },
			{ mark: 'done' as Mark, label: o.answer },
			{ mark: 'candidate' as Mark, label: o.word },
		],
	};
}

/* ------------------------------------------------------------------ step figures */

const stepsOf = <I,>(demo: { run: (i: I, l: Lang) => Iterable<unknown>; example: I }) => collect(demo.run(demo.example, 'en') as Iterable<never>, 400) as { msg?: string; args?: Record<string, unknown> }[];

/** Indices of the step figures (the same in EN and VI). */
export function trieSteps() {
	const st = stepsOf(triePageDemo);
	const at = (msg: string, key: string, value: unknown) => {
		const k = st.findIndex((s) => s.msg === msg && s.args?.[key] === value);
		if (k < 0) throw new Error(`trie step not found: ${msg} ${key}=${String(value)}`);
		return k;
	};
	return {
		endAb: at('end', 'w', 'ab'),
		followAbab: at('follow', 'pre', 'ab'),
		endAbab: at('end', 'w', 'abab'),
		endCb: at('end', 'w', 'cb'),
		foundAb: at('found', 'q', 'ab'),
		prefixAba: at('prefixOnly', 'q', 'aba'),
		noEdgeCa: at('noEdge', 'q', 'ca'),
		total: st.length,
	};
}

export function wcSteps() {
	const st = stepsOf(wordCombDemo);
	const find = (pred: (s: { msg?: string; args?: Record<string, unknown> }) => boolean, what: string) => {
		const k = st.findIndex(pred);
		if (k < 0) throw new Error(`word-combinations step not found: ${what}`);
		return k;
	};
	return {
		stop3: find((s) => s.msg === 'stop' && s.args?.i === 3, 'stop at i = 3'),
		word2: find((s) => s.msg === 'word' && s.args?.i === 2, 'word at i = 2'),
		word0b: find((s) => s.msg === 'word' && s.args?.i === 0 && s.args?.j === 3, 'word abab at i = 0'),
		done: st.length - 1,
		total: st.length,
	};
}

/* ------------------------------------------------------------------ numbers of the page */

/** Bytes of one node of templates/strings/trie-basic.cpp: array<int, 26> + end_count + pass_count. */
export const NODE_BYTES = 26 * 4 + 2 * 4;

/** CSES 1731 Word Combinations limits and the numbers derived from them. */
export function numbers() {
	const n = 5000;
	const k = 100_000;
	const total = 1_000_000;
	const maxNodes = total + 1;
	const trieBytes = maxNodes * NODE_BYTES;
	// The brute force tries every word at every start: n starts × total length characters at worst.
	const bruteOps = n * total;
	// The trie walk reads at most min(n - i, longest word) characters from start i: at most n(n+1)/2.
	const walkOps = (n * (n + 1)) / 2;
	// vector<Node> doubles its capacity: the last reallocation briefly holds the old and new buffers.
	const cap = 2 ** Math.ceil(Math.log2(maxNodes));
	const peakBytes = (cap + cap / 2) * NODE_BYTES;
	return { n, k, total, maxNodes, trieBytes, bruteOps, walkOps, cap, peakBytes, dpBytes: (n + 1) * 8 };
}

/** The "fits in 1 second?" table: brute force n * total vs trie walk n(n+1)/2 + total (build). */
export const SCALE = [
	{ n: 100, total: 10_000 },
	{ n: 1000, total: 100_000 },
	{ n: 5000, total: 1_000_000 },
].map(({ n, total }) => ({ n, total, brute: n * total, trie: (n * (n + 1)) / 2 + total }));

/** The worked example, for the text. */
export const EXAMPLE = { dict: DICT, queries: QUERIES, s: SAMPLE_S };
