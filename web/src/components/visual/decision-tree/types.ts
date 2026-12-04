/**
 * "Which technique do I need?" decision trees: the data format.
 *
 * A tree is plain data: questions with 2..7 answers, each answer leading to another question or to a leaf.
 * A leaf names one or more topic pages by their id under `topics/` (e.g. "graphs/lca",
 * "foundations/patterns/prefix-sums"); the component reads each page's title in the page language, so the
 * tree holds no topic titles of its own. EN and VI text sit side by side, like components/diagrams/specs.ts.
 */
export type Lang = 'en' | 'vi';
export type Text = Record<Lang, string>;

export const t = (en: string, vi: string): Text => ({ en, vi });

export interface TreeLeaf {
	/** Topic ids under `topics/`, the first one is the main pick; later ones are drawn as "also" chips. */
	topics: string[];
	/** Optional short note under the chips (a formula, a caveat). */
	note?: Text;
}

export interface TreeQuestion {
	q: Text;
	/** Optional one-line hint under the question (what to look for in the statement). */
	hint?: Text;
	answers: TreeAnswer[];
}

export interface TreeAnswer {
	/** The answer as the reader would say it ("Range adds, read once at the end"). */
	a: Text;
	to: TreeNode;
}

export type TreeNode = TreeQuestion | TreeLeaf;

export interface DecisionTreeSpec {
	/** Area slug the tree belongs to (its overview page), e.g. "graphs". */
	area: string;
	title: Text;
	/** One sentence under the title: how to read the tree. */
	lead?: Text;
	root: TreeQuestion;
}

export const isLeaf = (n: TreeNode): n is TreeLeaf => 'topics' in n;

/** Every topic id used by a tree, in reading order (duplicates kept). */
export function leafTopics(node: TreeNode): string[] {
	if (isLeaf(node)) return [...node.topics];
	return node.answers.flatMap((ans) => leafTopics(ans.to));
}

/** Route of a topic page relative to the site base: "topics/graphs/lca/" (VI pages get a "vi/" prefix). */
export function topicRoute(id: string, lang: Lang): string {
	return `${lang === 'vi' ? 'vi/' : ''}topics/${id}/`;
}
