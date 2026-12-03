/**
 * The Trie page's two visualizers (EN and VI share them):
 * - `triePageDemo`: the strings engine's trie demo (insert / contains of templates/strings/trie-basic.cpp),
 *   opened on the page's dictionary {ab, abab, c, cb};
 * - `wordCombDemo`: the motivating problem's DP walk (solutions/strings/trie/wordcombinations.cpp):
 *   for each start i, walk s[i], s[i+1], ... down the trie and add dp[j + 1] at every word end.
 * Convention: 0-based std::string, node 0 = root, dp indexed 0..n with dp[n] = 1.
 */
import solution from '../../../../../solutions/strings/trie/wordcombinations.cpp?raw';
import { extractBlock, lineFinder, randInt, type EngineDemo, type ParseResult } from '../kit/stepper/demo';
import type { Lang, Messages, Step } from '../kit/types';
import { trieDemo, type TrieInput } from '../engines/strings/demos/trie';
import { randomWord } from '../engines/strings/demos/common';
import { TrieModel, type Mark, type StrFrame, type StrTrieNode } from '../engines/strings/types';

/** The page's dictionary (also the motivating problem's sample) and its three searches. */
export const DICT = ['ab', 'abab', 'c', 'cb'];
export const QUERIES = ['ab', 'aba', 'ca'];
export const SAMPLE_S = 'ababc';
export const MOD = 1_000_000_007;

export const triePageDemo: EngineDemo<TrieInput, StrFrame> = { ...trieDemo, id: 'trie-page', example: { words: DICT, queries: QUERIES } };

/* ------------------------------------------------------------------ Word Combinations walk */

export interface WcInput {
	s: string;
	words: string[];
}

export const WC_CODE = `// solutions/strings/trie/wordcombinations.cpp (after the words are inserted)\n${extractBlock(solution, 'vector<long long> dp(n + 1, 0);', 'cout << dp[0]')}`;
const line = lineFinder(WC_CODE);
export const WC_LINES = {
	base: line('dp[n] = 1;'),
	start: line('int node = 0;'),
	step: line('node = trie.nodes[node].next'),
	stop: line('if (node == -1) break;'),
	add: line('dp[i] = (dp[i] +'),
	outer: line('for (int i = n - 1; i >= 0; --i)'),
};

const T = {
	en: { s: 'string s', dp: 'dp[i] = ways to split s[i, n)', trie: 'trie of the words (e = end_count)', ans: 'dp[0]', nodes: 'nodes', walked: 'characters walked' },
	vi: { s: 'xâu s', dp: 'dp[i] = số cách tách s[i, n)', trie: 'trie của các từ (e = end_count)', ans: 'dp[0]', nodes: 'số nút', walked: 'số ký tự đã đi' },
} as const;

export const wcMessages: Messages = {
	en: {
		start: 'The {k} word(s) are in a trie of {nodes} nodes (node 0 = root). dp[i] = number of ways to split s[i, n) into words; fill i = n - 1 down to 0.',
		base: 'dp[{n}] = 1: the empty suffix has exactly one split (no words).',
		move: 'i = {i}, j = {j}: follow "{ch}" to node {v}. Some word starts with "{pre}", so keep walking.',
		word: 'i = {i}, j = {j}: node {v} ends {e} word(s) "{pre}": dp[{i}] += {e} × dp[{j1}] = {add}, so dp[{i}] = {cur} so far.',
		stop: 'i = {i}, j = {j}: node {v} has no edge "{ch}": no word starts with "{pre}", stop. dp[{i}] = {cur}.',
		end: 'i = {i}: the walk reached the end of s. dp[{i}] = {cur}.',
		done: 'Answer dp[0] = {ans}. In total the walks read {walked} characters: each start reads only prefixes that exist in the trie, never every word.',
	},
	vi: {
		start: '{k} từ đã nằm trong một trie {nodes} nút (nút 0 = gốc). dp[i] = số cách tách s[i, n) thành các từ; tính i = n - 1 lùi về 0.',
		base: 'dp[{n}] = 1: hậu tố rỗng có đúng một cách tách (không dùng từ nào).',
		move: 'i = {i}, j = {j}: đi theo "{ch}" tới nút {v}. Có từ bắt đầu bằng "{pre}", nên đi tiếp.',
		word: 'i = {i}, j = {j}: nút {v} là điểm kết thúc của {e} từ "{pre}": dp[{i}] += {e} × dp[{j1}] = {add}, vậy tạm thời dp[{i}] = {cur}.',
		stop: 'i = {i}, j = {j}: nút {v} không có cạnh "{ch}": không từ nào bắt đầu bằng "{pre}", dừng. dp[{i}] = {cur}.',
		end: 'i = {i}: đường đi đã tới cuối s. dp[{i}] = {cur}.',
		done: 'Đáp án dp[0] = {ans}. Tổng cộng các lần đi đọc {walked} ký tự: mỗi vị trí bắt đầu chỉ đọc các tiền tố có trong trie, không bao giờ thử mọi từ.',
	},
};

const wcErrors: Messages = {
	en: { s: 's: 1–12 lowercase letters.', words: 'Words: 1–6 words of 1–6 lowercase letters.' },
	vi: { s: 's: 1–12 chữ cái thường.', words: 'Các từ: 1–6 từ, mỗi từ 1–6 chữ cái thường.' },
};

export interface WcResult {
	dp: number[];
	nodes: number;
	walked: number;
}

/** Plain DP without a trie (the brute force of the page), for tests. */
export function wordCombBrute(s: string, words: string[]): number[] {
	const n = s.length;
	const dp = Array<number>(n + 1).fill(0);
	dp[n] = 1;
	for (let i = n - 1; i >= 0; i -= 1) for (const w of words) if (s.startsWith(w, i)) dp[i] = (dp[i] + dp[i + w.length]) % MOD;
	return dp;
}

export function* wordCombRun({ s, words }: WcInput, lang: Lang): Generator<Step<StrFrame>> {
	const t = T[lang];
	const trie = new TrieModel();
	for (const w of words) trie.insert(w);
	const n = s.length;
	const dp: (number | null)[] = Array(n + 1).fill(null);
	let walked = 0;

	const frame = (i: number | null, j: number | null, path: number[], tip: Mark | null, read: number | null, mismatch = false): StrFrame => {
		const sMarks: Record<number, Mark | undefined> = {};
		if (i !== null && j !== null) {
			for (let k = i; k < j; k += 1) sMarks[k] = 'range';
			if (j < n) sMarks[j] = mismatch ? 'bad' : 'active';
		}
		const dpMarks: Record<number, Mark | undefined> = {};
		if (i !== null) dpMarks[i] = 'active';
		if (read !== null) dpMarks[read] = 'candidate';
		const nodeMarks: Record<number, Mark | undefined> = {};
		path.forEach((v, k) => (nodeMarks[v] = k === path.length - 1 && tip ? tip : 'visited'));
		const nodes: StrTrieNode[] = trie.nodes.map((x) => ({
			id: x.id,
			parent: x.parent,
			label: x.id,
			sub: `e${x.end}`,
			edgeLabel: x.parent === null ? undefined : x.ch,
			mark: nodeMarks[x.id],
			edgeMark: nodeMarks[x.id] && x.parent !== null && path.includes(x.parent) ? 'visited' : undefined,
		}));
		const pointers = [] as { at: number; label: string; mark?: Mark }[];
		if (i !== null) pointers.push({ at: i, label: 'i', mark: 'active' });
		if (j !== null && j !== i) pointers.push({ at: j, label: 'j', mark: mismatch ? 'bad' : 'active' });
		return {
			rows: [
				{ title: t.s, values: [...s], marks: sMarks, pointers },
				{ title: t.dp, values: [...dp], marks: dpMarks },
			],
			trie: { title: t.trie, nodes },
			stats: [
				{ label: t.nodes, value: trie.nodes.length },
				{ label: t.walked, value: walked },
			],
			legend: [
				{ mark: 'range', label: lang === 'en' ? 's[i, j): read so far' : 's[i, j): đã đọc' },
				{ mark: 'active', label: lang === 'en' ? 'current character / dp[i]' : 'ký tự đang xét / dp[i]' },
				{ mark: 'done', label: lang === 'en' ? 'a word ends here' : 'một từ kết thúc ở đây' },
				{ mark: 'candidate', label: lang === 'en' ? 'dp[j + 1] read' : 'dp[j + 1] được đọc' },
				{ mark: 'bad', label: lang === 'en' ? 'no edge: stop' : 'không có cạnh: dừng' },
			],
			result: { dp: [...dp], nodes: trie.nodes.length, walked } as unknown as Record<string, unknown>,
		};
	};

	yield { state: frame(null, null, [0], 'active', null), line: WC_LINES.outer, msg: 'start', args: { k: words.length, nodes: trie.nodes.length } };
	dp[n] = 1;
	yield { state: frame(null, null, [], null, n), line: WC_LINES.base, msg: 'base', vars: { [`dp[${n}]`]: 1 }, args: { n } };
	for (let i = n - 1; i >= 0; i -= 1) {
		dp[i] = 0;
		let node = 0;
		const path = [0];
		let stopped = false;
		for (let j = i; j < n; j += 1) {
			const nx = trie.nodes[node].next.get(s[j]);
			walked += 1;
			if (nx === undefined) {
				yield {
					state: frame(i, j, path, 'bad', null, true),
					line: WC_LINES.stop,
					msg: 'stop',
					vars: { i, j, node },
					args: { i, j, v: node, ch: s[j], pre: s.slice(i, j + 1), cur: dp[i]! },
				};
				stopped = true;
				break;
			}
			node = nx;
			path.push(node);
			const e = trie.nodes[node].end;
			if (e > 0) {
				const add = (e * dp[j + 1]!) % MOD;
				dp[i] = (dp[i]! + add) % MOD;
				yield {
					state: frame(i, j + 1, path, 'done', j + 1),
					line: WC_LINES.add,
					msg: 'word',
					vars: { i, j, node, [`dp[${i}]`]: dp[i]! },
					args: { i, j, v: node, e, pre: s.slice(i, j + 1), j1: j + 1, add, cur: dp[i]! },
				};
			} else {
				yield {
					state: frame(i, j + 1, path, 'active', null),
					line: WC_LINES.step,
					msg: 'move',
					vars: { i, j, node },
					args: { i, j, v: node, ch: s[j], pre: s.slice(i, j + 1) },
				};
			}
		}
		if (!stopped) yield { state: frame(i, n, path, null, null), line: WC_LINES.outer, msg: 'end', vars: { i, [`dp[${i}]`]: dp[i]! }, args: { i, cur: dp[i]! } };
	}
	yield { state: { ...frame(null, null, [], null, null), rows: [{ title: t.s, values: [...s] }, { title: t.dp, values: [...dp], marks: { 0: 'done' } }] }, msg: 'done', args: { ans: dp[0]!, walked } };
}

function parseWc(raw: Record<string, string>): ParseResult<WcInput> {
	const s = (raw.s ?? '').trim();
	if (!/^[a-z]{1,12}$/.test(s)) return { ok: false, error: 's' };
	const words = (raw.words ?? '').split(/[\s,;]+/).filter(Boolean);
	if (words.length < 1 || words.length > 6 || words.some((w) => !/^[a-z]{1,6}$/.test(w))) return { ok: false, error: 'words' };
	return { ok: true, value: { s, words } };
}

export const wordCombDemo: EngineDemo<WcInput, StrFrame> = {
	id: 'trie-wordcomb',
	code: WC_CODE,
	messages: wcMessages,
	errors: wcErrors,
	fields: [
		{ key: 's', label: { en: 's', vi: 's' }, hint: { en: '1–12 letters', vi: '1–12 chữ cái' }, size: 'grow' },
		{ key: 'words', label: { en: 'Words', vi: 'Các từ' }, hint: { en: '1–6 words', vi: '1–6 từ' }, size: 'grow' },
	],
	example: { s: SAMPLE_S, words: DICT },
	random: (rnd) => {
		const s = randomWord(rnd, randInt(rnd, 4, 9), 'ab');
		const words = new Set<string>();
		const k = randInt(rnd, 2, 5);
		for (let tries = 0; words.size < k && tries < 50; tries += 1) {
			const len = randInt(rnd, 1, 3);
			if (rnd() < 0.6 && s.length >= len) {
				const at = randInt(rnd, 0, s.length - len);
				words.add(s.slice(at, at + len));
			} else words.add(randomWord(rnd, len, 'ab'));
		}
		return { s, words: [...words] };
	},
	format: (x) => ({ s: x.s, words: x.words.join(' ') }),
	parse: parseWc,
	run: wordCombRun,
};
