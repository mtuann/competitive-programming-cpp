import type { Messages, Step } from '../kit/types';

export const EXAMPLE_STRING = 'abaabb';
export const MAX_LEN = 10;

export interface SamNode {
	id: number;
	len: number;
	link: number;
	/** Outgoing transitions, char -> state. */
	next: Record<string, number>;
	/** Longest substring of this state's class ('' for the root). */
	longest: string;
	isClone: boolean;
}

export interface SamState {
	s: string;
	/** Number of characters already appended (the one being appended is s[done] while `cur` is set). */
	done: number;
	nodes: SamNode[];
	last: number;
	cur: number | null;
	p: number | null;
	q: number | null;
	clone: number | null;
	/** True while q is too long for the new context (the clone case). */
	conflict: boolean;
	/** Transition highlighted in this step: [from, char]. */
	hotEdges: [number, string][];
	/** Suffix links highlighted in this step: [from]. */
	hotLinks: number[];
	/** States visited by the suffix-link walk of this extend() call. */
	walked: number[];
	/** Terminal states (shown at the end). */
	terminal: number[];
}

export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Extracts the extend() function from the template (with the State struct header for context). */
export function extractCode(template: string): string {
	const start = template.indexOf('struct SuffixAutomaton');
	const endExtend = template.indexOf('\n    void build', start);
	if (start < 0 || endExtend < 0) return template;
	return template.slice(start, endExtend).replace(/\s+$/, '') + '\n    // ...\n};';
}

export function parseInput(text: string): string | null {
	const t = text.trim().toLowerCase();
	return /^[a-z]{1,10}$/.test(t) ? t : null;
}

const show = (x: string) => (x === '' ? 'ε' : x);

export function* run(s: string, code: string): Generator<Step<SamState>> {
	const L = {
		create: lineOf(code, 'st[cur].len = st[last].len + 1'),
		walk: lineOf(code, 'st[p].next[c] = cur;'),
		root: lineOf(code, 'st[cur].link = 0;'),
		q: lineOf(code, 'int q = st[p].next[c]'),
		solid: lineOf(code, 'st[cur].link = q;'),
		clone: lineOf(code, 'st[clone].len = st[p].len + 1'),
		redirect: lineOf(code, 'st[p].next[c] = clone'),
		relink: lineOf(code, 'st[cur].link = clone'),
		last: lineOf(code, 'last = cur;'),
	};
	const nodes: SamNode[] = [{ id: 0, len: 0, link: -1, next: {}, longest: '', isClone: false }];
	let last = 0;
	const base = (): SamState => ({
		s,
		done: 0,
		nodes: [],
		last,
		cur: null,
		p: null,
		q: null,
		clone: null,
		conflict: false,
		hotEdges: [],
		hotLinks: [],
		walked: [],
		terminal: [],
	});
	let st = base();
	const snap = (extra: Partial<SamState> = {}): SamState => ({
		...st,
		nodes: nodes.map((n) => ({ ...n, next: { ...n.next } })),
		hotEdges: st.hotEdges.map((e) => [...e] as [number, string]),
		hotLinks: [...st.hotLinks],
		walked: [...st.walked],
		...extra,
	});

	yield { state: snap(), msg: 'start', args: { s } };

	for (let i = 0; i < s.length; i++) {
		const c = s[i];
		const cur = nodes.length;
		nodes.push({ id: cur, len: nodes[last].len + 1, link: -1, next: {}, longest: s.slice(0, i + 1), isClone: false });
		st = { ...base(), done: i, last, cur };
		yield {
			state: snap(),
			line: L.create,
			msg: 'create',
			vars: { c, cur, 'len[cur]': nodes[cur].len, last },
			args: { prefix: s.slice(0, i + 1), lenCur: nodes[cur].len },
		};

		let p = last;
		const walked: number[] = [];
		const added: [number, string][] = [];
		while (p !== -1 && nodes[p].next[c] === undefined) {
			nodes[p].next[c] = cur;
			walked.push(p);
			added.push([p, c]);
			p = nodes[p].link;
		}
		if (added.length) {
			st = { ...st, walked: [...walked], hotEdges: added, hotLinks: walked.slice(0, -1).concat(p === -1 ? [] : [walked.at(-1)!]), p: p === -1 ? null : p };
			yield {
				state: snap(),
				line: L.walk,
				msg: added.length === 1 ? 'walk1' : 'walk',
				vars: { c, cur, p: p === -1 ? '-1' : p },
				args: { from: walked.map((x) => x).join(', '), count: added.length },
			};
		}

		if (p === -1) {
			nodes[cur].link = 0;
			st = { ...st, hotEdges: [], hotLinks: [cur], p: null };
			yield { state: snap(), line: L.root, msg: 'linkRoot', vars: { c, cur, 'link[cur]': 0 } };
		} else {
			const q = nodes[p].next[c];
			st = { ...st, hotEdges: [[p, c]], hotLinks: [], p, q, walked: [...walked, p] };
			if (nodes[p].len + 1 === nodes[q].len) {
				yield {
					state: snap(),
					line: L.q,
					msg: 'qSolid',
					vars: { c, p, q, 'len[p]': nodes[p].len, 'len[q]': nodes[q].len },
					args: { lp1: nodes[p].len + 1, longestP: show(nodes[p].longest) },
				};
				nodes[cur].link = q;
				st = { ...st, hotEdges: [], hotLinks: [cur] };
				yield { state: snap(), line: L.solid, msg: 'linkQ', vars: { cur, q, 'link[cur]': q } };
			} else {
				st = { ...st, conflict: true };
				yield {
					state: snap(),
					line: L.q,
					msg: 'qConflict',
					vars: { c, p, q, 'len[p]': nodes[p].len, 'len[q]': nodes[q].len },
					args: { lp1: nodes[p].len + 1, longestQ: nodes[q].longest },
				};
				const clone = nodes.length;
				nodes.push({
					id: clone,
					len: nodes[p].len + 1,
					link: nodes[q].link,
					next: { ...nodes[q].next },
					longest: nodes[p].longest + c,
					isClone: true,
				});
				st = { ...st, clone, hotEdges: Object.keys(nodes[clone].next).map((ch) => [clone, ch] as [number, string]), hotLinks: [clone] };
				yield {
					state: snap(),
					line: L.clone,
					msg: 'clone',
					vars: { q, clone, 'len[clone]': nodes[clone].len, 'link[clone]': nodes[clone].link },
					args: { longestC: nodes[clone].longest, lenClone: nodes[clone].len },
				};
				const redirected: number[] = [];
				let pp = p;
				while (pp !== -1 && nodes[pp].next[c] === q) {
					nodes[pp].next[c] = clone;
					redirected.push(pp);
					pp = nodes[pp].link;
				}
				st = { ...st, hotEdges: redirected.map((x) => [x, c] as [number, string]), hotLinks: [], walked: [...walked, ...redirected] };
				yield {
					state: snap(),
					line: L.redirect,
					msg: redirected.length === 1 ? 'redirect1' : 'redirect',
					vars: { c, q, clone },
					args: { from: redirected.join(', ') },
				};
				nodes[q].link = clone;
				nodes[cur].link = clone;
				st = { ...st, hotEdges: [], hotLinks: [q, cur] };
				yield {
					state: snap(),
					line: L.relink,
					msg: 'relink',
					vars: { q, cur, clone, 'link[q]': clone, 'link[cur]': clone },
				};
			}
		}
		last = cur;
	}

	const terminal: number[] = [];
	for (let v = last; v !== -1; v = nodes[v].link) terminal.push(v);
	let distinct = 0;
	for (let v = 1; v < nodes.length; v++) distinct += nodes[v].len - nodes[nodes[v].link].len;
	st = { ...base(), done: s.length, last, terminal };
	yield {
		state: snap(),
		line: L.last,
		msg: 'done',
		vars: { states: nodes.length, distinct },
		args: { n: s.length, terminal: terminal.join(' → ') },
	};
}

export const messages: Messages = {
	en: {
		start: 'Build the suffix automaton of "{s}" one character at a time. Each state is a class of substrings with the same end positions; len = its longest string.',
		create: 'Append \'{c}\': new state {cur} for the whole prefix "{prefix}", len = len[last] + 1 = {lenCur}.',
		walk1: 'State {from} (last) has no \'{c}\' edge yet: add {from} —{c}→ {cur}, then follow its suffix link.',
		walk: 'Walk the suffix links from last: states {from} had no \'{c}\' edge, so each gets {c}→ {cur} ({count} new edges).',
		linkRoot: 'We fell off the root (p = −1): \'{c}\' never appeared before, so no proper suffix of the new prefix is old. link[{cur}] = 0.',
		qSolid: 'State {p} already has \'{c}\' → {q}, and len[{p}] + 1 = {lp1} = len[{q}]: state {q} is exactly "{longestP}" + \'{c}\', a perfect fit.',
		linkQ: 'So link[{cur}] = {q}. No clone needed.',
		qConflict: 'State {p} already has \'{c}\' → {q}, but len[{p}] + 1 = {lp1} < len[{q}]: state {q} ("{longestQ}") also holds longer strings that do not end here. It must be split.',
		clone: 'Clone {q} into {clone}: same outgoing edges and suffix link, but len = {lenClone}. The clone takes the short strings (up to "{longestC}").',
		redirect1: 'Redirect state {from}: its \'{c}\' edge now goes to the clone {clone} instead of {q}.',
		redirect: 'Keep walking suffix links while the \'{c}\' edge points to {q}: states {from} now point to the clone {clone}.',
		relink: 'Finally link[{q}] = link[{cur}] = {clone}: the clone is the longest suffix class shared by both.',
		done: 'Done: {states} states for a string of length {n} (at most 2n − 1). Terminal states (suffix-link path from last): {terminal}. Distinct substrings = Σ (len − len[link]) = {distinct}.',
	},
	vi: {
		start: 'Dựng automaton hậu tố (suffix automaton) của "{s}" từng ký tự một. Mỗi trạng thái là một lớp xâu con có cùng tập vị trí kết thúc; len = độ dài xâu dài nhất trong lớp.',
		create: 'Thêm \'{c}\': trạng thái mới {cur} cho cả tiền tố "{prefix}", len = len[last] + 1 = {lenCur}.',
		walk1: 'Trạng thái {from} (last) chưa có cạnh \'{c}\': thêm {from} —{c}→ {cur}, rồi đi theo liên kết hậu tố của nó.',
		walk: 'Đi theo liên kết hậu tố từ last: các trạng thái {from} chưa có cạnh \'{c}\', nên mỗi trạng thái được thêm {c}→ {cur} ({count} cạnh mới).',
		linkRoot: 'Đã đi quá gốc (p = −1): \'{c}\' chưa từng xuất hiện, nên không hậu tố thực sự nào của tiền tố mới đã có trước. link[{cur}] = 0.',
		qSolid: 'Trạng thái {p} đã có \'{c}\' → {q}, và len[{p}] + 1 = {lp1} = len[{q}]: trạng thái {q} đúng bằng "{longestP}" + \'{c}\', khớp hoàn toàn.',
		linkQ: 'Vậy link[{cur}] = {q}. Không cần nhân bản.',
		qConflict: 'Trạng thái {p} đã có \'{c}\' → {q}, nhưng len[{p}] + 1 = {lp1} < len[{q}]: trạng thái {q} ("{longestQ}") còn chứa các xâu dài hơn không kết thúc ở đây. Phải tách nó ra.',
		clone: 'Nhân bản (clone) {q} thành {clone}: giữ nguyên các cạnh đi ra và liên kết hậu tố, nhưng len = {lenClone}. Bản sao nhận các xâu ngắn (tới "{longestC}").',
		redirect1: 'Chuyển hướng trạng thái {from}: cạnh \'{c}\' của nó giờ trỏ tới bản sao {clone} thay vì {q}.',
		redirect: 'Tiếp tục đi theo liên kết hậu tố khi cạnh \'{c}\' còn trỏ tới {q}: các trạng thái {from} giờ trỏ tới bản sao {clone}.',
		relink: 'Cuối cùng link[{q}] = link[{cur}] = {clone}: bản sao là lớp hậu tố dài nhất chung của cả hai.',
		done: 'Xong: {states} trạng thái cho xâu độ dài {n} (tối đa 2n − 1). Các trạng thái kết thúc (đường liên kết hậu tố từ last): {terminal}. Số xâu con phân biệt = Σ (len − len[link]) = {distinct}.',
	},
};
