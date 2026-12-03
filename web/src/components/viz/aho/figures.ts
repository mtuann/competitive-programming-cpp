/**
 * Static figures and numbers of the Aho-Corasick page (EN and VI import the same functions). The step
 * figures are states of the visualizer's model (aho.ts runs the lines of templates/strings/aho-corasick.cpp)
 * on the worked example he, she, his, hers / ushers, picked by message; the counterexample (no push of
 * the visit counts up the failure links) and the numbers of "How Far It Scales" are computed here.
 * figures.test.ts asserts every number the page prints. Convention: 0-based std::string, node 0 = root.
 */
import template from '../../../../../templates/strings/aho-corasick.cpp?raw';
import { collect, type Lang, type Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import { EXAMPLE_PATTERNS, EXAMPLE_TEXT, codeFor, run, type AhoState } from './aho';

export const CODE = codeFor(template);

const T = {
	en: {
		root: 'root',
		trie: 'Trie of he, she, his, hers',
		auto: 'Trie + failure links + output link',
		linkShe: 'link(she) = next(h, e) = he',
		built: 'All failure links and out',
		scanShe: 'ushers, i = 3: state she',
		scanR: 'i = 4 (r): she → he → her',
		scanHers: 'i = 5 (s): state hers',
		ce: 'ba, a in ba: visits own → pushed',
		lActive: 'current node',
		lChain: 'failure links followed',
		lFound: 'pattern end reported',
		lQueue: 'in the BFS queue',
		lLink: 'failure link (dashed)',
		lDict: 'output link (green arrow)',
		lPath: 'path of the last word (hers)',
		lEnd: 'its terminal node',
		lBad: 'pattern "a": 0 visits, wrongly NO',
		lVisited: 'visited by the scan',
		text: 'text',
	},
	vi: {
		root: 'gốc',
		trie: 'Trie của he, she, his, hers',
		auto: 'Trie + link thất bại + link kết quả',
		linkShe: 'link(she) = next(h, e) = he',
		built: 'Đủ liên kết thất bại và out',
		scanShe: 'ushers, i = 3: trạng thái she',
		scanR: 'i = 4 (r): she → he → her',
		scanHers: 'i = 5 (s): trạng thái hers',
		ce: 'ba, a trong ba: lần ghé riêng → sau khi đẩy',
		lActive: 'nút đang xét',
		lChain: 'các link thất bại vừa đi',
		lFound: 'báo cuối một mẫu',
		lQueue: 'trong hàng đợi BFS',
		lLink: 'liên kết thất bại (nét đứt)',
		lDict: 'liên kết kết quả (mũi tên xanh lá)',
		lPath: 'đường đi của từ cuối (hers)',
		lEnd: 'nút kết thúc của nó',
		lBad: 'mẫu "a": 0 lần ghé, trả lời sai NO',
		lVisited: 'được trạng thái quét ghé',
		text: 'văn bản',
	},
} as const;

export interface AhoFigure {
	state: AhoState;
	title: string;
	root: string;
	showText: boolean;
	allDict?: boolean;
	noLinks?: boolean;
	legend: { mark: Mark; label: string }[];
}

type S = Step<AhoState>;
const steps = (): S[] => collect(run(EXAMPLE_PATTERNS, EXAMPLE_TEXT, CODE));
const pick = (s: S[], pred: (x: S) => boolean) => {
	const k = s.findIndex(pred);
	if (k < 0) throw new Error('figure step not found');
	return s[k];
};

/** The steps of the worked example the page shows, by name. */
export function exampleSteps() {
	const s = steps();
	const lastInsert = [...s].reverse().find((x) => x.msg.startsWith('insert'))!;
	return {
		total: s.length,
		trie: lastInsert,
		linkShe: pick(s, (x) => x.msg === 'build.link' && x.vars?.u === 'she'),
		built: pick(s, (x) => x.msg === 'build.done'),
		scanShe: pick(s, (x) => x.msg === 'scan.matchMany'),
		scanR: pick(s, (x) => x.msg === 'scan.fail' && x.vars?.ch === 'r'),
		scanHers: pick(s, (x) => x.msg === 'scan.match' && x.state.pos === 5),
		done: s[s.length - 1],
	};
}

export type FigureName = 'trie' | 'linkShe' | 'built' | 'scanShe' | 'scanR' | 'scanHers';

export function stepFigure(name: FigureName, lang: Lang): AhoFigure {
	const t = T[lang];
	const st = exampleSteps()[name].state;
	const base = { state: st, root: t.root };
	switch (name) {
		case 'trie':
			return {
				...base,
				title: t.trie,
				showText: false,
				noLinks: true,
				legend: [
					{ mark: 'visited', label: t.lPath },
					{ mark: 'active', label: t.lEnd },
				],
			};
		case 'linkShe':
			return {
				...base,
				title: t.linkShe,
				showText: false,
				legend: [
					{ mark: 'active', label: t.lActive },
					{ mark: 'visited', label: t.lChain },
					{ mark: 'candidate', label: t.lQueue },
				],
			};
		case 'built':
			return { ...base, title: t.built, showText: false, legend: [{ mark: 'candidate', label: t.lLink }] };
		default:
			return {
				...base,
				title: t[name],
				showText: true,
				legend: [
					{ mark: 'active', label: t.lActive },
					{ mark: 'visited', label: t.lChain },
					{ mark: 'done', label: t.lFound },
				],
			};
	}
}

/** F1: the whole automaton at once (all failure links that do not go to the root, and the output link she -> he). */
export function overview(lang: Lang): AhoFigure {
	const t = T[lang];
	return {
		state: exampleSteps().built.state,
		title: t.auto,
		root: t.root,
		showText: false,
		allDict: true,
		legend: [
			{ mark: 'candidate', label: t.lLink },
			{ mark: 'done', label: t.lDict },
		],
	};
}

/* ------------------------------------------------------------------ counterexample */

/** Finding Patterns without the reverse-BFS push: patterns ba, a; text ba. The scan's states are
 *  b, ba; the node "a" is never the current state, so its own visit count is 0 although "a" occurs
 *  (it is the failure-link target of "ba"). After the push visits[a] = 1. */
export const CE = { patterns: ['ba', 'a'], text: 'ba' };

export function counterexampleData() {
	const final = collect(run(CE.patterns, CE.text, CODE)).at(-1)!.state;
	const kid = (v: number, c: string) => final.nodes.find((n) => n.parent === v && n.ch === c)?.id;
	const visits = final.nodes.map(() => 0);
	let v = 0;
	for (const c of CE.text) {
		let x = v;
		while (kid(x, c) === undefined && x !== 0) x = final.nodes[x].link!;
		v = kid(x, c) ?? 0;
		visits[v] += 1;
	}
	const own = [...visits];
	// push in reverse BFS order = by decreasing depth
	const order = [...final.nodes].filter((n) => n.id !== 0).sort((a, b) => b.prefix.length - a.prefix.length);
	for (const n of order) visits[n.link!] += visits[n.id];
	return { final, own, pushed: visits };
}

export function counterexample(lang: Lang) {
	const t = T[lang];
	const { final, own, pushed } = counterexampleData();
	const nodes = final.nodes.map((n) => ({
		id: n.id,
		parent: n.parent,
		label: n.id === 0 ? t.root : n.prefix,
		sub: `${own[n.id]} → ${pushed[n.id]}`,
		mark: (n.prefix === 'a' ? 'bad' : own[n.id] > 0 ? 'visited' : undefined) as Mark | undefined,
	}));
	const extraEdges = final.nodes.filter((n) => n.id !== 0 && n.link !== 0).map((n) => ({ from: n.id, to: n.link!, mark: 'candidate' as Mark }));
	return {
		title: t.ce,
		nodes,
		extraEdges,
		legend: [
			{ mark: 'visited' as Mark, label: t.lVisited },
			{ mark: 'bad' as Mark, label: t.lBad },
			{ mark: 'candidate' as Mark, label: t.lLink },
		],
	};
}

/* ------------------------------------------------------------------ How Far It Scales */

/** CSES Finding Patterns limits: n = 1e5, k = 5e5, total pattern length M = 5e5. */
export function scale() {
	const n = 1e5;
	const M = 5e5;
	const NODE = 26 * 4 + 4 + 4; // bytes: next[26] + link + out
	const nodes = M + 1;
	const rows = [1e2, 1e3, 1e4, 5e5].map((k) => ({
		k,
		// one KMP per pattern: O(n + m_i) each, about k * n + M character steps
		perPattern: k * n + M,
		// Aho-Corasick: 26 transitions per node to build, one step per text character
		aho: 26 * nodes + n,
	}));
	return { n, M, NODE, nodes, rows, trieBytes: nodes * NODE };
}
