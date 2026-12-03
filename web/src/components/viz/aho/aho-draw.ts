/**
 * Drawing helpers shared by the interactive AhoViz and the static AhoFrame figures: AhoState -> kit
 * TreeView nodes / extra edges (failure links dashed, output links in green) and the text strip marks.
 */
import type { Mark } from '../kit/marks';
import type { AhoState } from './aho';

export interface DrawOptions {
	/** Root label ('root' / 'gốc'). */
	root: string;
	/** Also draw every output link (dict) that is not to the root (the overview). */
	allDict?: boolean;
	/** Draw no failure links at all (the plain trie). */
	noLinks?: boolean;
}

export function nodeMark(s: AhoState, id: number): Mark | undefined {
	if (s.reported.includes(id)) return 'done';
	if (s.active === id) return 'active';
	if (s.path.includes(id)) return 'visited';
	if (s.queue.includes(id)) return 'candidate';
	return undefined;
}

export function treeNodes(s: AhoState, o: DrawOptions) {
	return s.nodes.map((n) => ({
		id: n.id,
		parent: n.parent,
		label: n.id === 0 ? o.root : n.prefix,
		sub: n.out > 0 ? `out ${n.out}` : undefined,
		mark: nodeMark(s, n.id),
		edgeMark: (s.phase === 'insert' && s.path.includes(n.id) && n.parent !== null
			? 'visited'
			: s.phase === 'search' && s.active === n.id && !s.walked.length
				? 'active'
				: undefined) as Mark | undefined,
	}));
}

export function links(s: AhoState, o: DrawOptions) {
	if (s.phase === 'insert' || o.noLinks) return [];
	const hot = new Set<string>();
	if (s.hotLink) hot.add(`${s.hotLink[0]}>${s.hotLink[1]}`);
	for (const [a, b] of s.walked) hot.add(`${a}>${b}`);
	const out: { from: number; to: number; mark?: Mark }[] = [];
	for (const n of s.nodes) {
		if (n.id === 0 || n.link === null) continue;
		const isHot = hot.has(`${n.id}>${n.link}`);
		if (n.link === 0 && !isHot) continue;
		out.push({ from: n.id, to: n.link, mark: isHot ? 'active' : 'candidate' });
	}
	const dict = new Set(s.outLinks.map(([a, b]) => `${a}>${b}`));
	if (o.allDict) for (const n of s.nodes) if (n.id !== 0 && n.dict) dict.add(`${n.id}>${n.dict}`);
	for (const key of dict) {
		const [a, b] = key.split('>').map(Number);
		// an output link that coincides with the failure link replaces it (same arrow, green)
		const same = out.findIndex((e) => e.from === a && e.to === b);
		if (same >= 0) out.splice(same, 1);
		out.push({ from: a, to: b, mark: 'done' });
	}
	// draw hot links last so they sit on top
	const rank = (m?: Mark) => (m === 'active' ? 2 : m === 'done' ? 1 : 0);
	return out.sort((a, b) => rank(a.mark) - rank(b.mark));
}

export function textMarks(s: AhoState) {
	const marks: Record<number, Mark> = {};
	for (let i = 0; i < s.text.length; i++) {
		if (i < s.pos) marks[i] = 'visited';
		else if (i === s.pos) marks[i] = 'active';
	}
	if (s.reported.length) {
		const longest = Math.max(...s.reported.map((id) => s.nodes[id].word!.length));
		for (let i = s.pos - longest + 1; i <= s.pos; i++) marks[i] = 'done';
	}
	return marks;
}

export function bracketOf(s: AhoState): [number, number] | null {
	if (!s.reported.length) return null;
	const longest = Math.max(...s.reported.map((id) => s.nodes[id].word!.length));
	return [s.pos - longest + 1, s.pos];
}
