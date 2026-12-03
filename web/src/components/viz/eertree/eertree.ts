/**
 * Model of the Eertree build, stepping through the lines of templates/strings/eertree.cpp.
 * One node = one distinct palindrome; node 0 is the odd root (len -1), node 1 the even root (len 0).
 * `last` is the longest palindromic suffix of the processed prefix.
 */
import type { Messages, Step } from '../kit/types';

export const EXAMPLE_STRING = 'abaabab';
export const MAX_LEN = 10;

export interface EerNode {
	id: number;
	len: number;
	link: number;
	/** Outgoing transitions, char -> node of c + pal + c. */
	next: Record<string, number>;
	/** The palindrome itself ('' for the even root, '-' for the odd root). */
	pal: string;
	/** Number of palindromic suffixes of this palindrome, itself included. */
	depth: number;
}

export interface EerState {
	s: string;
	/** Characters already appended; the one being appended is s[done] while a step is in flight. */
	done: number;
	nodes: EerNode[];
	last: number;
	/** Node created by this append, if any. */
	created: number | null;
	/** Node the walk stopped at (the palindrome the new character wraps). */
	cur: number | null;
	/** Nodes visited by the first suffix-link walk. */
	walk: number[];
	/** Nodes visited by the second walk, the one that sets the suffix link. */
	walk2: number[];
	/** An existing node reused by this append (no new palindrome). */
	reused: number | null;
	hotEdges: [number, string][];
	hotLinks: number[];
}

export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Extracts the struct up to build() from the template. */
export function extractCode(template: string): string {
	const start = template.indexOf('struct Eertree');
	const end = template.indexOf('\n    void build', start);
	if (start < 0 || end < 0) return template;
	return template.slice(start, end).replace(/\s+$/, '') + '\n    // ...\n};';
}

export function parseInput(text: string): string | null {
	const t = text.trim().toLowerCase();
	return /^[a-z]{1,10}$/.test(t) ? t : null;
}

export function* run(s: string, code: string): Generator<Step<EerState>> {
	const L = {
		pos: lineOf(code, 'int pos = static_cast<int>(s.size()) - 1;'),
		walk: lineOf(code, 'int cur = get_link(last, pos);'),
		exists: lineOf(code, 'if (tree[cur].next[x] != -1) {'),
		create: lineOf(code, 'tree.push_back(Node(tree[cur].len + 2));'),
		linkEven: lineOf(code, 'tree[now].link = 1;'),
		linkWalk: lineOf(code, 'tree[now].link = tree[get_link(tree[cur].link, pos)].next[x];'),
		depth: lineOf(code, 'tree[now].depth = tree[tree[now].link].depth + 1;'),
		last: lineOf(code, 'last = now;'),
	};
	const nodes: EerNode[] = [
		{ id: 0, len: -1, link: 0, next: {}, pal: '-', depth: 0 },
		{ id: 1, len: 0, link: 0, next: {}, pal: '', depth: 0 },
	];
	let last = 1;
	const base = (done: number): EerState => ({
		s,
		done,
		nodes: [],
		last,
		created: null,
		cur: null,
		walk: [],
		walk2: [],
		reused: null,
		hotEdges: [],
		hotLinks: [],
	});
	let st = base(0);
	const snap = (extra: Partial<EerState> = {}): EerState => ({
		...st,
		nodes: nodes.map((n) => ({ ...n, next: { ...n.next } })),
		walk: [...st.walk],
		walk2: [...st.walk2],
		hotEdges: st.hotEdges.map((e) => [...e] as [number, string]),
		hotLinks: [...st.hotLinks],
		...extra,
	});

	yield { state: snap(), msg: 'start', args: { s } };

	const fits = (v: number, pos: number) => pos - 1 - nodes[v].len >= 0 && s[pos - 1 - nodes[v].len] === s[pos];

	for (let pos = 0; pos < s.length; pos++) {
		const c = s[pos];
		st = { ...base(pos), last };
		yield {
			state: snap(),
			line: L.pos,
			msg: 'append',
			vars: { pos, c, last, 'len[last]': nodes[last].len },
			args: { prefix: s.slice(0, pos + 1), longest: nodes[last].pal === '-' ? '-' : nodes[last].pal || 'ε' },
		};

		const walk: number[] = [];
		let v = last;
		while (!fits(v, pos)) {
			walk.push(v);
			v = nodes[v].link;
		}
		walk.push(v);
		const cur = v;
		st = { ...st, walk: [...walk], cur };
		yield {
			state: snap(),
			line: L.walk,
			msg: walk.length === 1 ? 'walk1' : 'walk',
			vars: { c, cur, 'len[cur]': nodes[cur].len },
			args: { chain: walk.join(' → '), tried: walk.length - 1, wrapped: nodes[cur].pal === '-' ? 'ε' : nodes[cur].pal || 'ε' },
		};

		if (nodes[cur].next[c] !== undefined) {
			const reused = nodes[cur].next[c];
			last = reused;
			st = { ...st, reused, last, hotEdges: [[cur, c]] };
			yield {
				state: snap(),
				line: L.exists,
				msg: 'reuse',
				vars: { c, cur, last: reused },
				args: { pal: nodes[reused].pal },
			};
			continue;
		}

		const now = nodes.length;
		nodes.push({ id: now, len: nodes[cur].len + 2, link: 0, next: {}, pal: '', depth: 0 });
		nodes[now].pal = s.slice(pos - nodes[now].len + 1, pos + 1);
		nodes[cur].next[c] = now;
		st = { ...st, created: now, hotEdges: [[cur, c]] };
		yield {
			state: snap(),
			line: L.create,
			msg: 'create',
			vars: { now, 'len[now]': nodes[now].len, cur },
			args: { pal: nodes[now].pal },
		};

		if (nodes[now].len === 1) {
			nodes[now].link = 1;
			st = { ...st, hotEdges: [], hotLinks: [now], walk2: [] };
			yield { state: snap(), line: L.linkEven, msg: 'linkEven', vars: { now, 'link[now]': 1 } };
		} else {
			const walk2: number[] = [];
			let u = nodes[cur].link;
			while (!fits(u, pos)) {
				walk2.push(u);
				u = nodes[u].link;
			}
			walk2.push(u);
			nodes[now].link = nodes[u].next[c];
			st = { ...st, walk2: [...walk2], hotEdges: [[u, c]], hotLinks: [now] };
			yield {
				state: snap(),
				line: L.linkWalk,
				msg: 'linkWalk',
				vars: { now, u, 'link[now]': nodes[now].link },
				args: { chain: walk2.join(' → '), pal: nodes[nodes[now].link].pal },
			};
		}
		nodes[now].depth = nodes[nodes[now].link].depth + 1;
		last = now;
		st = { ...st, last, hotEdges: [], hotLinks: [] };
		yield {
			state: snap(),
			line: L.depth,
			msg: 'depth',
			vars: { now, 'depth[now]': nodes[now].depth, last: now },
			args: { pal: nodes[now].pal },
		};
	}

	st = { ...base(s.length), last };
	yield {
		state: snap(),
		line: L.last,
		msg: 'done',
		vars: { nodes: nodes.length, distinct: nodes.length - 2 },
		args: { n: s.length, longest: nodes[last].pal || 'ε', depth: nodes[last].depth },
	};
}

export const messages: Messages = {
	en: {
		start: 'Build the eertree of "{s}" one character at a time. Node 0 is the odd root (len −1), node 1 the even root (len 0); every other node is one distinct palindrome.',
		append: 'Append \'{c}\' at position {pos}. The longest palindromic suffix so far is node {last} ("{longest}").',
		walk1: 'Node {cur} works straight away: the character before "{wrapped}" is \'{c}\', so \'{c}\' + "{wrapped}" + \'{c}\' is a palindrome ending here.',
		walk: 'Follow the suffix links {chain}: the first {tried} candidates cannot be wrapped by \'{c}\'. Node {cur} ("{wrapped}") can, so the new palindrome is \'{c}\' + "{wrapped}" + \'{c}\'.',
		reuse: 'Node {cur} already has a \'{c}\' edge: "{pal}" was seen before, so no new node. Only last moves, to {last}.',
		create: 'New node {now} for "{pal}", len = len[{cur}] + 2 = {len[now]}. This is the one new distinct palindrome of this append.',
		linkEven: 'A single letter: its only proper palindromic suffix is the empty string, so link[{now}] = 1 (the even root).',
		linkWalk: 'Keep walking from link[cur] ({chain}) to find the longest proper palindromic suffix: link[{now}] = {link[now]} ("{pal}").',
		depth: 'depth[{now}] = depth[link] + 1 = {depth[now]}: that is how many palindromes end at this position. last = {now} ("{pal}").',
		done: 'Done: {nodes} nodes for a string of length {n}, so {distinct} distinct palindromic substrings (never more than n). The longest palindromic suffix is "{longest}", with {depth} palindromes ending at the last position.',
	},
	vi: {
		start: 'Dựng eertree của "{s}" từng ký tự một. Nút 0 là gốc lẻ (len −1), nút 1 là gốc chẵn (len 0); mọi nút khác là một xâu đối xứng phân biệt.',
		append: 'Thêm \'{c}\' ở vị trí {pos}. Xâu đối xứng hậu tố dài nhất hiện tại là nút {last} ("{longest}").',
		walk1: 'Nút {cur} dùng được ngay: ký tự ngay trước "{wrapped}" là \'{c}\', nên \'{c}\' + "{wrapped}" + \'{c}\' là một xâu đối xứng kết thúc tại đây.',
		walk: 'Đi theo liên kết hậu tố {chain}: {tried} ứng viên đầu không bọc được bằng \'{c}\'. Nút {cur} ("{wrapped}") thì được, nên xâu đối xứng mới là \'{c}\' + "{wrapped}" + \'{c}\'.',
		reuse: 'Nút {cur} đã có cạnh \'{c}\': "{pal}" đã gặp trước đó, nên không tạo nút mới. Chỉ có last chuyển sang {last}.',
		create: 'Nút mới {now} cho "{pal}", len = len[{cur}] + 2 = {len[now]}. Đây là xâu đối xứng phân biệt mới duy nhất của lần thêm này.',
		linkEven: 'Một chữ cái đơn: hậu tố đối xứng thực sự duy nhất của nó là xâu rỗng, nên link[{now}] = 1 (gốc chẵn).',
		linkWalk: 'Đi tiếp từ link[cur] ({chain}) để tìm hậu tố đối xứng thực sự dài nhất: link[{now}] = {link[now]} ("{pal}").',
		depth: 'depth[{now}] = depth[link] + 1 = {depth[now]}: đó là số xâu đối xứng kết thúc tại vị trí này. last = {now} ("{pal}").',
		done: 'Xong: {nodes} nút cho xâu độ dài {n}, tức {distinct} xâu con đối xứng phân biệt (không bao giờ quá n). Hậu tố đối xứng dài nhất là "{longest}", với {depth} xâu đối xứng kết thúc ở vị trí cuối.',
	},
};
