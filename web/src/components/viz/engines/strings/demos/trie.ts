/** Demo: trie insert and search with pass_count / end_count (Trie of templates/strings/trie-basic.cpp). */
import { lineFinder, randInt, type EngineDemo, type ParseResult } from '../../../kit/stepper/demo';
import type { Lang, Messages } from '../../../kit/types';
import { strErrors, strLabels } from '../labels';
import { TrieModel, type Chip, type Mark, type StrFrame, type StrStep, type StrTrieNode } from '../types';
import { chars, field, legendOf, randomWord, trieCode } from './common';

export interface TrieInput {
	words: string[];
	queries: string[];
}

export const TRIE_CODE = trieCode();
const line = lineFinder(TRIE_CODE);
export const TRIE_LINES = {
	root: line('nodes[cur].pass_count++;'),
	create: line('nodes[cur].next[c] = static_cast<int>(nodes.size());'),
	step: line('cur = nodes[cur].next[c];'),
	end: line('nodes[cur].end_count++;'),
	fail: line('return false;'),
	found: line('return nodes[cur].end_count > 0;'),
};

export function* trieRun({ words, queries }: TrieInput, lang: Lang): Generator<StrStep> {
	const t = strLabels[lang];
	const trie = new TrieModel();
	const results: Chip[] = [];
	const legend = legendOf(lang, [
		['active', 'lCompare'],
		['visited', 'lPath'],
		['candidate', 'lNew'],
		['done', 'lFound'],
		['bad', 'lMismatch'],
	]);

	const frame = (word: string, title: string, pos: number | null, marks: Record<number, Mark | undefined>, edgeMarks: Record<number, Mark | undefined> = {}, wordMark?: Mark): StrFrame => {
		const nodes: StrTrieNode[] = trie.nodes.map((x) => ({
			id: x.id,
			parent: x.parent,
			label: x.id,
			sub: `p${x.pass} e${x.end}`,
			edgeLabel: x.parent === null ? undefined : x.ch,
			mark: marks[x.id],
			edgeMark: edgeMarks[x.id],
		}));
		const wm: Record<number, Mark | undefined> = {};
		if (pos !== null) {
			for (let k = 0; k < pos; k += 1) wm[k] = 'visited';
			if (pos < word.length) wm[pos] = wordMark ?? 'active';
		}
		return {
			rows: word ? [{ title, values: chars(word), marks: wm, pointers: pos !== null && pos < word.length ? [{ at: pos, label: 'ch', mark: wordMark ?? 'active' }] : [] }] : [],
			trie: { title: t.trie, nodes },
			panels: results.length ? [{ kind: 'chips', title: t.query, items: results.map((c) => ({ ...c })) }] : [],
			stats: [
				{ label: t.nodes, value: trie.nodes.length },
				{ label: t.words, value: trie.nodes[0].pass },
			],
			legend,
			result: {
				nodes: trie.nodes.map((x) => ({ word: trie.word(x.id), pass: x.pass, end: x.end })),
				found: results.map((c) => c.mark === 'done'),
			},
		};
	};

	yield { state: frame('', '', null, { 0: 'active' }), msg: 'start', args: { w: words.length, q: queries.length } };
	for (const w of words) {
		const title = `${t.word}: insert("${w}")`;
		let cur = 0;
		trie.nodes[0].pass += 1;
		const path: Record<number, Mark | undefined> = { 0: 'active' };
		yield { state: frame(w, title, 0, path), line: TRIE_LINES.root, msg: 'insert', vars: { cur: 0 }, args: { w, p: trie.nodes[0].pass } };
		for (let k = 0; k < w.length; k += 1) {
			const ch = w[k];
			let nx = trie.nodes[cur].next.get(ch);
			const created = nx === undefined;
			if (nx === undefined) {
				nx = trie.nodes.length;
				trie.nodes.push({ id: nx, parent: cur, ch, next: new Map(), pass: 0, end: 0 });
				trie.nodes[cur].next.set(ch, nx);
			}
			path[cur] = 'visited';
			cur = nx;
			trie.nodes[cur].pass += 1;
			path[cur] = created ? 'candidate' : 'active';
			const edges: Record<number, Mark | undefined> = Object.fromEntries(Object.keys(path).map((id) => [Number(id), 'visited' as Mark]));
			edges[cur] = created ? 'candidate' : 'active';
			yield {
				state: frame(w, title, k, path, edges),
				line: created ? TRIE_LINES.create : TRIE_LINES.step,
				msg: created ? 'create' : 'follow',
				vars: { cur, c: ch },
				args: { ch, v: cur, p: trie.nodes[cur].pass, pre: w.slice(0, k + 1) },
			};
		}
		trie.nodes[cur].end += 1;
		path[cur] = 'done';
		yield { state: frame(w, title, w.length, path), line: TRIE_LINES.end, msg: 'end', vars: { cur }, args: { w, v: cur, e: trie.nodes[cur].end } };
	}
	for (const q of queries) {
		const title = `${t.query}: contains("${q}")`;
		let cur = 0;
		const path: Record<number, Mark | undefined> = { 0: 'active' };
		let ok = true;
		for (let k = 0; k < q.length; k += 1) {
			const nx = trie.nodes[cur].next.get(q[k]);
			if (nx === undefined) {
				path[cur] = 'bad';
				results.push({ text: q, sub: t.missing, mark: 'bad' });
				yield { state: frame(q, title, k, path, {}, 'bad'), line: TRIE_LINES.fail, msg: 'noEdge', vars: { cur, c: q[k] }, args: { q, ch: q[k], v: cur, pre: q.slice(0, k) || '""' } };
				ok = false;
				break;
			}
			path[cur] = 'visited';
			cur = nx;
			path[cur] = 'active';
			const edges: Record<number, Mark | undefined> = Object.fromEntries(Object.keys(path).map((id) => [Number(id), 'visited' as Mark]));
			yield { state: frame(q, title, k, path, edges), line: TRIE_LINES.step, msg: 'walk', vars: { cur, c: q[k] }, args: { ch: q[k], v: cur, p: trie.nodes[cur].pass, pre: q.slice(0, k + 1) } };
		}
		if (!ok) continue;
		const e = trie.nodes[cur].end;
		path[cur] = e > 0 ? 'done' : 'bad';
		results.push({ text: q, sub: e > 0 ? t.found : t.missing, mark: e > 0 ? 'done' : 'bad' });
		yield { state: frame(q, title, q.length, path), line: TRIE_LINES.found, msg: e > 0 ? 'found' : 'prefixOnly', vars: { cur }, args: { q, v: cur, e, p: trie.nodes[cur].pass } };
	}
	yield { state: frame('', '', null, {}), msg: 'done', args: { n: trie.nodes.length, w: words.length, total: words.reduce((a, w) => a + w.length, 0) } };
}

export const trieMessages: Messages = {
	en: {
		start: 'Insert {w} word(s) into a trie, then answer {q} search(es). Node 0 is the root (the empty prefix); each node shows p = pass_count (words through it) and e = end_count (words ending at it).',
		insert: 'insert("{w}"): start at the root; its pass_count becomes {p}.',
		create: 'No edge "{ch}" yet: create node {v} for the prefix "{pre}" and move there (p = {p}).',
		follow: 'Edge "{ch}" exists: move to node {v}, shared prefix "{pre}" (p = {p}). Shared prefixes are stored once.',
		end: 'The word "{w}" ends at node {v}: end_count = {e}.',
		walk: 'Follow "{ch}" to node {v} (prefix "{pre}", {p} word(s) pass through it).',
		noEdge: 'contains("{q}"): node {v} has no edge "{ch}" after the prefix {pre}, so no inserted word starts that way: false.',
		found: 'contains("{q}"): the walk ends at node {v} with end_count = {e} > 0: true.',
		prefixOnly: 'contains("{q}"): node {v} exists ({p} word(s) have this prefix) but end_count = 0, so "{q}" itself was never inserted: false.',
		done: 'Done: {n} nodes for {w} word(s) of total length {total}: at most total length + 1 nodes, each operation O(|word|).',
	},
	vi: {
		start: 'Chèn {w} từ vào trie, rồi trả lời {q} truy vấn tìm kiếm. Nút 0 là gốc (tiền tố rỗng); mỗi nút ghi p = pass_count (số từ đi qua) và e = end_count (số từ kết thúc tại đó).',
		insert: 'insert("{w}"): bắt đầu ở gốc; pass_count của gốc thành {p}.',
		create: 'Chưa có cạnh "{ch}": tạo nút {v} cho tiền tố "{pre}" rồi đi xuống đó (p = {p}).',
		follow: 'Đã có cạnh "{ch}": đi xuống nút {v}, tiền tố chung "{pre}" (p = {p}). Tiền tố chung chỉ được lưu một lần.',
		end: 'Từ "{w}" kết thúc ở nút {v}: end_count = {e}.',
		walk: 'Đi theo "{ch}" tới nút {v} (tiền tố "{pre}", có {p} từ đi qua).',
		noEdge: 'contains("{q}"): nút {v} không có cạnh "{ch}" sau tiền tố {pre}, nên không từ nào đã chèn bắt đầu như vậy: false.',
		found: 'contains("{q}"): đường đi dừng ở nút {v} với end_count = {e} > 0: true.',
		prefixOnly: 'contains("{q}"): nút {v} tồn tại ({p} từ có tiền tố này) nhưng end_count = 0, nên chính "{q}" chưa từng được chèn: false.',
		done: 'Xong: {n} nút cho {w} từ có tổng độ dài {total}: không quá tổng độ dài + 1 nút, mỗi thao tác O(|từ|).',
	},
};

function parseWords(raw: string | undefined, min: number, max: number, key: string): ParseResult<string[]> {
	const ws = (raw ?? '').split(/[\s,;]+/).filter(Boolean);
	if (ws.length < min || ws.length > max || ws.some((w) => !/^[a-z]{1,6}$/.test(w))) return { ok: false, error: key };
	return { ok: true, value: ws };
}

export function parseTrie(raw: Record<string, string>): ParseResult<TrieInput> {
	const words = parseWords(raw.words, 1, 6, 'words');
	if (!words.ok) return words;
	const queries = parseWords(raw.queries, 0, 3, 'queries');
	if (!queries.ok) return queries;
	return { ok: true, value: { words: words.value, queries: queries.value } };
}

export const trieDemo: EngineDemo<TrieInput, StrFrame> = {
	id: 'str-trie',
	code: TRIE_CODE,
	messages: trieMessages,
	errors: strErrors,
	fields: [
		{ key: 'words', ...field('Insert', 'Chèn', '1–6 words', '1–6 từ') },
		{ key: 'queries', ...field('Search', 'Tìm', '0–3 words', '0–3 từ') },
	],
	example: { words: ['cat', 'car', 'cart', 'do', 'dog'], queries: ['car', 'ca', 'dot'] },
	random: (rnd) => {
		const words: string[] = [];
		const nw = randInt(rnd, 3, 5);
		while (words.length < nw) {
			const base = words.length && rnd() < 0.6 ? words[randInt(rnd, 0, words.length - 1)].slice(0, randInt(rnd, 1, 3)) : '';
			words.push((base + randomWord(rnd, randInt(rnd, 1, 3), 'abc')).slice(0, 6));
		}
		const queries = [words[randInt(rnd, 0, nw - 1)], words[randInt(rnd, 0, nw - 1)].slice(0, 2), randomWord(rnd, randInt(rnd, 1, 3), 'abc')];
		return { words, queries };
	},
	format: (x) => ({ words: x.words.join(' '), queries: x.queries.join(' ') }),
	parse: parseTrie,
	run: trieRun,
};
