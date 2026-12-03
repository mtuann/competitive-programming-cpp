import type { Messages, Step } from '../kit/types';

export const EXAMPLE_PATTERNS = ['he', 'she', 'his', 'hers'];
export const EXAMPLE_TEXT = 'ushers';

export type Phase = 'insert' | 'build' | 'search' | 'done';

export interface AhoNode {
	id: number;
	parent: number | null;
	/** Character on the trie edge from the parent ('' for the root). */
	ch: string;
	/** The prefix this node spells ('' for the root). */
	prefix: string;
	/** Failure link, or null while it is not computed yet. */
	link: number | null;
	/** Pattern ending exactly here, if any. */
	word: string | null;
	/** Number of patterns ending at this node or at a suffix of it (after build). */
	out: number;
	/** Output link (dictionary suffix link): the nearest node on the failure chain that ends a pattern; 0 = none. */
	dict: number | null;
}

export interface Match {
	word: string;
	/** Inclusive 0-based range in the text. */
	start: number;
	end: number;
}

export interface AhoState {
	phase: Phase;
	nodes: AhoNode[];
	/** Node being processed (insert / BFS pop / scan state). */
	active: number | null;
	/** Nodes on the current path (inserted word path, or link chain walked during the scan). */
	path: number[];
	/** BFS queue, front first. */
	queue: number[];
	/** Failure link highlighted in this step (from -> to). */
	hotLink: [number, number] | null;
	/** Failure links walked during this scan step. */
	walked: [number, number][];
	/** Nodes whose pattern is reported in this step. */
	reported: number[];
	/** Output links followed to report them (from -> to). */
	outLinks: [number, number][];
	text: string;
	/** Text position being read (-1 = none yet). */
	pos: number;
	matches: Match[];
}

/** 1-based line of the first line in `code` containing `needle` (0 when absent). */
export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Extracts `struct AhoCorasick { ... };` from the template. */
export function extractStruct(template: string): string {
	const start = template.indexOf('struct AhoCorasick');
	const end = template.indexOf('\n};', start);
	if (start < 0 || end < 0) return template;
	return template.slice(start, end + 3);
}

/** The code panel: the template's struct, whose count_matches() is the scan loop. */
export function codeFor(template: string): string {
	return extractStruct(template);
}

/** Validates the input; returns an error-free normalized form or null. */
export function parseInput(patternsText: string, text: string): { patterns: string[]; text: string } | null {
	const patterns = patternsText
		.split(/[\s,;]+/)
		.map((p) => p.trim().toLowerCase())
		.filter(Boolean);
	const t = text.trim().toLowerCase();
	if (patterns.length === 0 || patterns.length > 6) return null;
	if (patterns.some((p) => !/^[a-z]{1,6}$/.test(p))) return null;
	if (!/^[a-z]{1,12}$/.test(t)) return null;
	const unique = [...new Set(patterns)];
	if (trieSize(unique) > 18) return null;
	return { patterns: unique, text: t };
}

export function trieSize(patterns: string[]): number {
	const prefixes = new Set<string>(['']);
	for (const p of patterns) for (let i = 1; i <= p.length; i++) prefixes.add(p.slice(0, i));
	return prefixes.size;
}

/** All (word, start, end) occurrences, by brute force. */
export function bruteMatches(patterns: string[], text: string): Match[] {
	const out: Match[] = [];
	for (let end = 0; end < text.length; end++) {
		for (const w of patterns) {
			const start = end - w.length + 1;
			if (start >= 0 && text.slice(start, end + 1) === w) out.push({ word: w, start, end });
		}
	}
	return out;
}

const sortMatches = (m: Match[]) =>
	[...m].sort((a, b) => a.end - b.end || b.word.length - a.word.length || a.word.localeCompare(b.word));
export { sortMatches };

export function* run(patterns: string[], text: string, code: string): Generator<Step<AhoState>> {
	const L = {
		newNode: lineOf(code, 'trie[v].next[c] = static_cast<int>(trie.size())'),
		outPP: lineOf(code, 'trie[v].out++'),
		rootKids: lineOf(code, 'trie[u].link = 0'),
		pop: lineOf(code, 'q.pop()'),
		outAdd: lineOf(code, 'trie[v].out += trie[trie[v].link].out'),
		link: lineOf(code, 'trie[u].link = trie[trie[v].link].next[c]'),
		fill: lineOf(code, 'trie[v].next[c] = trie[trie[v].link].next[c]'),
		scanStep: lineOf(code, "v = trie[v].next[ch - 'a']"),
		scanOut: lineOf(code, 'total += trie[v].out'),
	};

	const nodes: AhoNode[] = [{ id: 0, parent: null, ch: '', prefix: '', link: null, word: null, out: 0, dict: null }];
	const child = new Map<string, number>(); // `${v}:${c}` -> u
	const kid = (v: number, c: string) => child.get(`${v}:${c}`);

	let st: Omit<AhoState, 'nodes'> = {
		phase: 'insert',
		active: null,
		path: [],
		queue: [],
		hotLink: null,
		walked: [],
		reported: [],
		outLinks: [],
		text,
		pos: -1,
		matches: [],
	};
	const snap = (extra: Partial<AhoState> = {}): AhoState => ({
		...st,
		nodes: nodes.map((n) => ({ ...n })),
		path: [...st.path],
		queue: [...st.queue],
		walked: [...st.walked],
		reported: [...st.reported],
		outLinks: st.outLinks.map(([a, b]) => [a, b] as [number, number]),
		matches: [...st.matches],
		...extra,
	});

	yield { state: snap(), msg: 'start', args: { count: patterns.length, patterns: patterns.join(', ') } };

	// Phase 1: insert every word.
	for (const w of patterns) {
		let v = 0;
		const path = [0];
		let created = 0;
		for (const c of w) {
			let u = kid(v, c);
			if (u === undefined) {
				u = nodes.length;
				nodes.push({ id: u, parent: v, ch: c, prefix: nodes[v].prefix + c, link: null, word: null, out: 0, dict: null });
				child.set(`${v}:${c}`, u);
				created++;
			}
			v = u;
			path.push(v);
		}
		nodes[v].word = w;
		nodes[v].out++;
		st = { ...st, active: v, path };
		yield {
			state: snap(),
			line: created ? L.newNode : L.outPP,
			msg: created === 0 ? 'insert.shared' : created === w.length ? 'insert.new' : 'insert.partial',
			vars: { word: w, 'new nodes': created, 'trie size': nodes.length },
			args: { shared: w.length - created, created },
		};
	}

	// Phase 2: BFS for failure links.
	nodes[0].link = 0;
	nodes[0].dict = 0;
	const rootKids = nodes.filter((n) => n.parent === 0).map((n) => n.id);
	for (const u of rootKids) {
		nodes[u].link = 0;
		nodes[u].dict = 0;
	}
	st = { ...st, phase: 'build', active: 0, path: [], queue: [...rootKids] };
	yield {
		state: snap(),
		line: L.rootKids,
		msg: 'build.root',
		vars: { queue: rootKids.map((u) => nodes[u].prefix).join(' ') || '∅' },
	};

	const queue = [...rootKids];
	while (queue.length) {
		const v = queue.shift()!;
		const before = nodes[v].out;
		const lv = nodes[v].link!;
		nodes[v].out += nodes[lv].out;
		st = { ...st, active: v, queue: [...queue], hotLink: v === 0 ? null : [v, lv] };
		const kids = nodes.filter((n) => n.parent === v).map((n) => n.id);
		if (nodes[lv].out > 0) {
			yield {
				state: snap(),
				line: L.outAdd,
				msg: 'build.popOut',
				vars: { v: nodes[v].prefix, 'link(v)': show(nodes[lv].prefix), 'out[v]': nodes[v].out },
				args: { before, add: nodes[lv].out, linkv: show(nodes[lv].prefix), outv: nodes[v].out },
			};
		} else if (kids.length === 0) {
			yield {
				state: snap(),
				line: L.pop,
				msg: 'build.popLeaf',
				vars: { v: nodes[v].prefix, queue: queue.map((u) => nodes[u].prefix).join(' ') || '∅' },
			};
		}
		for (const u of kids) {
			const c = nodes[u].ch;
			// walk links from link(v) until a node with child c (the filled automaton does this in O(1))
			let x = lv;
			const chain: number[] = [];
			while (kid(x, c) === undefined && x !== 0) {
				chain.push(x);
				x = nodes[x].link!;
			}
			const target = kid(x, c) !== undefined && kid(x, c) !== u ? kid(x, c)! : 0;
			nodes[u].link = target;
			nodes[u].dict = nodes[target].word ? target : nodes[target].dict!;
			queue.push(u);
			st = { ...st, active: u, queue: [...queue], hotLink: [u, target], path: [v, lv, ...chain] };
			yield {
				state: snap(),
				line: L.link,
				msg: target === 0 ? 'build.linkRoot' : 'build.link',
				vars: { v: nodes[v].prefix, c, u: nodes[u].prefix, 'link(u)': show(nodes[target].prefix) },
				args: { lv: show(nodes[lv].prefix), linku: show(nodes[target].prefix) },
			};
		}
		st = { ...st, path: [] };
	}

	st = { ...st, active: null, queue: [], hotLink: null, path: [] };
	yield { state: snap(), line: L.fill, msg: 'build.done', vars: { 'trie size': nodes.length } };

	// Phase 3: scan the text.
	st = { ...st, phase: 'search' };
	let v = 0;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		const from = v;
		const walked: [number, number][] = [];
		let x = v;
		while (kid(x, c) === undefined && x !== 0) {
			walked.push([x, nodes[x].link!]);
			x = nodes[x].link!;
		}
		v = kid(x, c) ?? 0;
		// report along output links: the node itself (if it ends a pattern), then dict, dict of dict, ...
		const reported: number[] = [];
		const outLinks: [number, number][] = [];
		for (let y = nodes[v].word ? v : nodes[v].dict!; y !== 0; y = nodes[y].dict!) reported.push(y);
		for (let k = 0; k + 1 < reported.length; k++) outLinks.push([reported[k], reported[k + 1]]);
		if (reported.length && reported[0] !== v) outLinks.unshift([v, reported[0]]);
		const found = reported.map((y) => ({ word: nodes[y].word!, start: i - nodes[y].word!.length + 1, end: i }));
		const chainNodes = walked.map(([a]) => a);
		st = { ...st, active: v, pos: i, walked, path: chainNodes, reported: [], outLinks: [], hotLink: null };
		const vars = { i, ch: c, v: show(nodes[v].prefix), 'out[v]': nodes[v].out };
		const msg = walked.length === 0 ? (kid(from, c) !== undefined ? 'scan.edge' : 'scan.root') : v === 0 ? 'scan.failRoot' : 'scan.fail';
		const args = { from: show(nodes[from].prefix), via: [from, ...walked.map(([, b]) => b)].map((x) => show(nodes[x].prefix)).join(' → '), outv: nodes[v].out };
		yield { state: snap(), line: L.scanStep, msg, vars, args };
		if (found.length) {
			st = { ...st, reported, outLinks, matches: [...st.matches, ...found] };
			yield {
				state: snap(),
				line: L.scanOut,
				msg: found.length > 1 ? 'scan.matchMany' : 'scan.match',
				vars,
				args: { words: found.map((f) => f.word).join(', '), end: i, outv: nodes[v].out },
			};
		}
	}

	st = { ...st, phase: 'done', active: null, walked: [], path: [], reported: [], outLinks: [], pos: text.length };
	yield {
		state: snap(),
		msg: 'done',
		vars: { matches: st.matches.length },
		args: { n: text.length },
	};
}

function show(prefix: string) {
	return prefix === '' ? 'root' : prefix;
}

export const messages: Messages = {
	en: {
		start: 'Patterns {patterns}. First insert all {count} words into a trie; each node is a prefix of some pattern.',
		'insert.new': 'Insert "{word}": no shared prefix, so {created} new nodes hang off the root.',
		'insert.partial': 'Insert "{word}": the first {shared} letter(s) already exist (shared prefix), so only {created} new nodes are added.',
		'insert.shared': 'Insert "{word}": every letter already exists in the trie, so we only mark the node as the end of a word.',
		'build.root': 'Build failure links with BFS. Children of the root get link = root (a 1-letter string has no shorter non-empty suffix). Queue: {queue}.',
		'build.popLeaf': 'Pop "{v}": it has no children, nothing more to do.',
		'build.popOut': 'Pop "{v}": its link "{linkv}" ends {add} pattern(s), so out[{v}] = {before} + {add} = {outv}. Reaching "{v}" also means reaching "{linkv}".',
		'build.link': 'Child "{u}" (via \'{c}\'): start from link("{v}") = "{lv}" and follow \'{c}\' → link("{u}") = "{linku}", the longest proper suffix of "{u}" that is in the trie.',
		'build.linkRoot': 'Child "{u}" (via \'{c}\'): no proper suffix of "{u}" is a trie prefix, so link("{u}") = root.',
		'build.done': 'All failure links are known. Missing edges are filled with "where the link chain would go", so the scan never has to loop.',
		'scan.edge': 'Read \'{ch}\' at i = {i}: "{from}" has a child for \'{ch}\', go to "{v}".',
		'scan.root': 'Read \'{ch}\' at i = {i}: no word starts with \'{ch}\' here, stay at the root.',
		'scan.fail': 'Read \'{ch}\' at i = {i}: "{from}" has no child \'{ch}\'. Fall back along failure links ({via}), then follow \'{ch}\' to "{v}" — no characters are re-read.',
		'scan.failRoot': 'Read \'{ch}\' at i = {i}: no suffix of "{from}" can be extended by \'{ch}\' ({via}), so return to the root.',
		'scan.match': 'out["{v}"] > 0: pattern "{words}" ends at position {end}.',
		'scan.matchMany': 'out["{v}"] = {outv}: patterns {words} all end at position {end}. The output links (green) jump straight from one pattern end to the next on the failure chain.',
		done: 'Scanned all {n} characters once and found {matches} occurrences, including overlapping ones.',
	},
	vi: {
		start: 'Các mẫu {patterns}. Trước hết chèn cả {count} từ vào cây tiền tố (trie); mỗi nút là một tiền tố của một mẫu nào đó.',
		'insert.new': 'Chèn "{word}": không có tiền tố chung, nên thêm {created} nút mới từ gốc.',
		'insert.partial': 'Chèn "{word}": {shared} chữ đầu đã có sẵn (tiền tố chung), chỉ cần thêm {created} nút mới.',
		'insert.shared': 'Chèn "{word}": mọi chữ đã có trong trie, chỉ cần đánh dấu nút này là cuối một từ.',
		'build.root': 'Dựng liên kết thất bại (failure link) bằng BFS. Các con của gốc có link = gốc (xâu 1 chữ không có hậu tố thực sự khác rỗng). Hàng đợi: {queue}.',
		'build.popLeaf': 'Lấy "{v}" ra khỏi hàng đợi: không có con, không phải làm gì thêm.',
		'build.popOut': 'Lấy "{v}" ra: link của nó là "{linkv}", nơi kết thúc {add} mẫu, nên out[{v}] = {before} + {add} = {outv}. Đến được "{v}" nghĩa là cũng đến được "{linkv}".',
		'build.link': 'Con "{u}" (qua \'{c}\'): bắt đầu từ link("{v}") = "{lv}" rồi đi theo \'{c}\' → link("{u}") = "{linku}", hậu tố thực sự dài nhất của "{u}" có trong trie.',
		'build.linkRoot': 'Con "{u}" (qua \'{c}\'): không hậu tố thực sự nào của "{u}" là tiền tố trong trie, nên link("{u}") = gốc.',
		'build.done': 'Đã có đủ liên kết thất bại. Các cạnh còn thiếu được điền bằng "nơi chuỗi link sẽ dẫn tới", nên khi quét không bao giờ phải lặp.',
		'scan.edge': 'Đọc \'{ch}\' tại i = {i}: "{from}" có con theo \'{ch}\', đi tới "{v}".',
		'scan.root': 'Đọc \'{ch}\' tại i = {i}: không từ nào bắt đầu bằng \'{ch}\' ở đây, ở lại gốc.',
		'scan.fail': 'Đọc \'{ch}\' tại i = {i}: "{from}" không có con \'{ch}\'. Lùi theo liên kết thất bại ({via}), rồi đi theo \'{ch}\' tới "{v}" — không phải đọc lại ký tự nào.',
		'scan.failRoot': 'Đọc \'{ch}\' tại i = {i}: không hậu tố nào của "{from}" nối được thêm \'{ch}\' ({via}), quay về gốc.',
		'scan.match': 'out["{v}"] > 0: mẫu "{words}" kết thúc tại vị trí {end}.',
		'scan.matchMany': 'out["{v}"] = {outv}: các mẫu {words} cùng kết thúc tại vị trí {end}. Liên kết kết quả (màu xanh lá) nhảy thẳng từ nút cuối mẫu này tới nút cuối mẫu kế tiếp trên chuỗi liên kết thất bại.',
		done: 'Đã quét {n} ký tự đúng một lần và tìm được {matches} lần xuất hiện, kể cả các lần chồng lên nhau.',
	},
};
