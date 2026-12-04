/**
 * Layout of a decision tree as an SVG flowchart (pure: no DOM, tested in layout.test.ts).
 *
 * Reading rule, the same at every question:
 * - answers that end at a page go to the RIGHT, stacked as cards (answer text + topic chips);
 * - answers that lead to another question go DOWN; with several of them, a trunk on the left feeds each one,
 *   indented one step, so a subtree never overlaps the next one.
 * Text is wrapped with a width estimate for the site font, so the layout needs no browser.
 */
import { isLeaf, type Lang, type TreeLeaf, type TreeNode, type TreeQuestion } from './types';

export const G = {
	/** question lozenge width, point depth, font size and line height */
	qw: 236,
	qPoint: 18,
	qFont: 13.5,
	qLine: 17.5,
	qPadY: 15,
	/** leaf card width, padding */
	lw: 272,
	lPad: 10,
	aFont: 12,
	aLine: 15,
	chipFont: 13,
	chipLine: 16,
	chipPadY: 6,
	chipGap: 6,
	/** gap between a question's right point and its leaf cards; the bus runs in the middle */
	gapX: 38,
	leafGap: 10,
	/** vertical gap before a child question (room for its answer tag) */
	gapY: 18,
	tagFont: 11.5,
	tagLine: 14,
	tagPadX: 8,
	tagPadY: 4,
	indent: 58,
	margin: 6,
} as const;

/** Width of a string in px for the site's sans font (IBM Plex Sans / system-ui), a slight over-estimate. */
export function textWidth(text: string, fontSize: number): number {
	let em = 0;
	for (const ch of text) {
		if (/[ilj.,:;'|!()[\]1 ]/.test(ch)) em += 0.3;
		else if (/[ft/\-]/.test(ch)) em += 0.38;
		else if (/[mwMW@]/.test(ch)) em += 0.84;
		else if (/[A-Z]/.test(ch)) em += 0.66;
		else if (/[0-9]/.test(ch)) em += 0.57;
		else em += 0.55;
	}
	return em * fontSize;
}

/** Greedy word wrap to `maxWidth` px; a word longer than a line stays on its own line. */
export function wrap(text: string, maxWidth: number, fontSize: number): string[] {
	const words = text.split(/\s+/).filter(Boolean);
	const lines: string[] = [];
	let cur = '';
	for (const w of words) {
		const next = cur ? `${cur} ${w}` : w;
		if (cur && textWidth(next, fontSize) > maxWidth) {
			lines.push(cur);
			cur = w;
		} else cur = next;
	}
	if (cur) lines.push(cur);
	return lines.length ? lines : [''];
}

export interface QBox {
	id: string;
	x: number;
	y: number;
	w: number;
	h: number;
	lines: string[];
	depth: number;
}
export interface Tag {
	x: number;
	y: number;
	w: number;
	h: number;
	lines: string[];
}
export interface Chip {
	topic: string;
	primary: boolean;
	x: number;
	y: number;
	w: number;
	h: number;
	lines: string[];
}
export interface LeafCard {
	id: string;
	x: number;
	y: number;
	w: number;
	h: number;
	answer: string[];
	chips: Chip[];
	note: string[];
	noteY: number;
}
export interface Edge {
	d: string;
	/** ends in an arrow head */
	arrow: boolean;
}
export interface TreeLayout {
	width: number;
	height: number;
	questions: QBox[];
	tags: Tag[];
	leaves: LeafCard[];
	edges: Edge[];
}

/** Lozenge ("rounded diamond") outline for a question box. */
export function lozengePath(b: { x: number; y: number; w: number; h: number }, point = G.qPoint): string {
	const { x, y, w, h } = b;
	const r = 7;
	const my = y + h / 2;
	// straight top and bottom, pointed left and right, corners softened with quadratic curves
	return [
		`M${x + point + r},${y}`,
		`H${x + w - point - r}`,
		`Q${x + w - point},${y} ${x + w - point + r * 0.6},${y + r * 0.9}`,
		`L${x + w - r * 0.4},${my - r * 0.6}`,
		`Q${x + w},${my} ${x + w - r * 0.4},${my + r * 0.6}`,
		`L${x + w - point + r * 0.6},${y + h - r * 0.9}`,
		`Q${x + w - point},${y + h} ${x + w - point - r},${y + h}`,
		`H${x + point + r}`,
		`Q${x + point},${y + h} ${x + point - r * 0.6},${y + h - r * 0.9}`,
		`L${x + r * 0.4},${my + r * 0.6}`,
		`Q${x},${my} ${x + r * 0.4},${my - r * 0.6}`,
		`L${x + point - r * 0.6},${y + r * 0.9}`,
		`Q${x + point},${y} ${x + point + r},${y}`,
		'Z',
	].join(' ');
}

const r1 = (v: number) => Math.round(v * 10) / 10;

export function layoutTree(root: TreeQuestion, lang: Lang, title: (topic: string) => string): TreeLayout {
	const out: TreeLayout = { width: 0, height: 0, questions: [], tags: [], leaves: [], edges: [] };
	let qid = 0;
	let lid = 0;

	const leafCard = (leaf: TreeLeaf, answer: string, x: number, y: number): LeafCard => {
		const inner = G.lw - 2 * G.lPad;
		const answerLines = wrap(answer, inner, G.aFont);
		let cy = y + G.lPad + answerLines.length * G.aLine + 6;
		const chips: Chip[] = leaf.topics.map((topic, i) => {
			const lines = wrap(title(topic), inner - 30, G.chipFont);
			const w = Math.min(inner, Math.max(...lines.map((l) => textWidth(l, G.chipFont))) + 34);
			const h = lines.length * G.chipLine + 2 * G.chipPadY;
			const chip = { topic, primary: i === 0, x: x + G.lPad, y: cy, w: r1(w), h, lines };
			cy += h + G.chipGap;
			return chip;
		});
		cy -= G.chipGap;
		const note = leaf.note ? wrap(leaf.note[lang], inner, G.aFont) : [];
		const noteY = cy + 6;
		if (note.length) cy = noteY + note.length * G.aLine;
		return { id: `l${lid++}`, x, y, w: G.lw, h: r1(cy - y + G.lPad), answer: answerLines, chips, note, noteY };
	};

	/** Places question `q` with its top-left at (x, y); returns its box and the bottom y of everything it placed. */
	const place = (q: TreeQuestion, x: number, y: number, depth: number): { box: QBox; bottom: number } => {
		const lines = wrap(q.q[lang], G.qw - 2 * G.qPoint - 18, G.qFont);
		const h = Math.max(52, lines.length * G.qLine + 2 * G.qPadY);
		const box: QBox = { id: `q${qid++}`, x, y, w: G.qw, h, lines, depth };
		out.questions.push(box);
		const cy = y + h / 2;
		let bottom = y + h;

		// 1. answers that end at a page: cards on the right
		const leafAnswers = q.answers.filter((a) => isLeaf(a.to));
		if (leafAnswers.length) {
			const lx = x + G.qw + G.gapX;
			const bus = x + G.qw + G.gapX / 2;
			let ly = y;
			const mids: number[] = [];
			for (const a of leafAnswers) {
				const card = leafCard(a.to as TreeLeaf, a.a[lang], lx, ly);
				out.leaves.push(card);
				mids.push(card.y + Math.min(card.h / 2, 26));
				ly = card.y + card.h + G.leafGap;
			}
			bottom = Math.max(bottom, ly - G.leafGap);
			const top = Math.min(cy, ...mids);
			const low = Math.max(cy, ...mids);
			out.edges.push({ d: `M${x + G.qw},${r1(cy)} H${bus}`, arrow: false });
			if (low - top > 0.5) out.edges.push({ d: `M${bus},${r1(top)} V${r1(low)}`, arrow: false });
			for (const m of mids) out.edges.push({ d: `M${bus},${r1(m)} H${lx - 1}`, arrow: true });
		}

		// 2. answers that lead to another question: below
		const qAnswers = q.answers.filter((a) => !isLeaf(a.to));
		const single = qAnswers.length === 1;
		const trunk = x + G.qPoint + 12;
		let lastMid = y + h;
		for (const a of qAnswers) {
			const cx = single ? x : x + G.indent;
			const tagLines = wrap(a.a[lang], (single ? G.qw : G.lw) - 2 * G.tagPadX, G.tagFont);
			const tagW = r1(Math.max(...tagLines.map((l) => textWidth(l, G.tagFont))) + 2 * G.tagPadX);
			const tagH = tagLines.length * G.tagLine + 2 * G.tagPadY;
			const tagY = bottom + G.gapY;
			const tagX = single ? x + G.qw / 2 - tagW / 2 : cx + G.qPoint;
			out.tags.push({ x: r1(tagX), y: tagY, w: tagW, h: tagH, lines: tagLines });
			const childY = tagY + tagH + 10;
			const { box: child, bottom: childBottom } = place(a.to as TreeQuestion, cx, childY, depth + 1);
			if (single) {
				// straight down through the tag
				out.edges.push({ d: `M${x + G.qw / 2},${y + h} V${childY - 1}`, arrow: true });
			} else {
				const mid = childY + child.h / 2;
				out.edges.push({ d: `M${trunk},${r1(mid)} H${cx - 1}`, arrow: true });
				lastMid = mid;
			}
			bottom = childBottom;
		}
		if (qAnswers.length > 1) {
			// the trunk leaves the lozenge's flat bottom edge and stops at the last branch
			out.edges.push({ d: `M${trunk},${y + h} V${r1(lastMid)}`, arrow: false });
		}
		out.width = Math.max(out.width, x + G.qw, ...out.leaves.map((l) => l.x + l.w));
		return { box, bottom };
	};

	const { bottom } = place(root, G.margin, G.margin, 0);
	out.width = r1(out.width + G.margin);
	out.height = r1(bottom + G.margin);
	return out;
}

/** Depth of the deepest question (root = 0), for tests and for picking the mobile breakpoint. */
export function maxDepth(node: TreeNode, d = 0): number {
	if (isLeaf(node)) return d - 1;
	return Math.max(d, ...node.answers.map((a) => maxDepth(a.to, d + 1)));
}
