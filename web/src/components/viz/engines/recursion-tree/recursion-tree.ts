/**
 * recursion-tree engine: a recursion / search tree that grows step by step, plus the call stack.
 * A page's generator drives a `CallTree` recorder (enter / ret / prune / memo) and yields
 * `{ state: tree.snapshot(), ... }`. RecursionTree.svelte plays the steps; RecursionTreeView.svelte draws
 * one state (also without JS); RecursionTreeFigure.svelte draws one chosen step as a static figure.
 */
import type { Mark } from '../../kit/marks';

/**
 * running  - the call executing now (amber)
 * waiting  - on the stack, waiting for a child call to return (blue: on the current path)
 * returned - finished, `value` known (green)
 * pruned   - cut off by a check before doing work (red)
 * memo     - answered from the memo table without recursing (purple)
 * pending  - drawn but not called yet (faded); optional, for "what will happen" pictures
 */
export type CallStatus = 'running' | 'waiting' | 'returned' | 'pruned' | 'memo' | 'pending';

export interface CallNode {
	id: number;
	parent: number | null;
	/** Text in the node, e.g. "fib(4)" or a partial solution. */
	label: string;
	/** Second line; default: "= value" once returned, "✗" when pruned, "memo" on a memo hit. */
	sub?: string;
	status: CallStatus;
	value?: string | number;
	/** Text in the call-stack panel; default `label`. */
	frame?: string;
	/** Overrides the status colour; null draws the node neutral (e.g. a finished leaf that is not a solution). */
	mark?: Mark | null;
	/** Small badge above the node (e.g. the order of the call). */
	badge?: string;
	/** Mark for the edge from the parent (default follows the status). */
	edgeMark?: Mark;
}

export interface MemoStrip {
	title?: string;
	/** Index labels (shown under the cells). */
	keys: (string | number)[];
	/** null = not computed yet. */
	values: (string | number | null)[];
	/** Position written this step (amber) and position read by a memo hit (purple). */
	write?: number | null;
	hit?: number | null;
}

export interface RecursionTreeState {
	nodes: CallNode[];
	/** Node ids on the call stack, bottom (first call) to top (running). */
	stack: number[];
	/** Optional memo table drawn as an array strip. */
	memo?: MemoStrip;
	/** Optional extra line under the stack (e.g. "found: {0,2}"). */
	note?: string;
}

const STATUS_MARK: Record<CallStatus, Mark | undefined> = {
	running: 'active',
	waiting: 'visited',
	returned: 'done',
	pruned: 'bad',
	memo: 'candidate',
	pending: 'muted',
};

export function markOf(n: CallNode): Mark | undefined {
	if (n.mark === null) return undefined;
	return n.mark ?? STATUS_MARK[n.status];
}

export function subOf(n: CallNode): string | undefined {
	if (n.sub !== undefined) return n.sub || undefined;
	if (n.status === 'returned' && n.value !== undefined) return `= ${n.value}`;
	if (n.status === 'memo') return n.value !== undefined ? `memo ${n.value}` : 'memo';
	if (n.status === 'pruned') return '✗';
	return undefined;
}

/**
 * Recorder for a recursion. Typical use inside a generator:
 *   const t = new CallTree();
 *   const id = t.enter('fib(4)');       // child of the running call; becomes running
 *   yield { state: t.snapshot(), ... };
 *   t.ret(3);                           // top call returns 3; its parent runs again
 */
export class CallTree {
	nodes: CallNode[] = [];
	stack: number[] = [];
	memo?: MemoStrip;
	note?: string;

	get top(): CallNode | undefined {
		return this.nodes[this.stack[this.stack.length - 1]];
	}

	/** Starts a call as a child of the running call (or as the root). Returns its id. */
	enter(label: string, extra: Partial<Omit<CallNode, 'id' | 'parent' | 'label' | 'status'>> = {}): number {
		const parent = this.top;
		if (parent) parent.status = 'waiting';
		const id = this.nodes.length;
		this.nodes.push({ id, parent: parent ? parent.id : null, label, status: 'running', ...extra });
		this.stack.push(id);
		return id;
	}

	private exit(status: CallStatus, patch: Partial<CallNode>) {
		const id = this.stack.pop();
		if (id === undefined) throw new Error('CallTree: exit with an empty stack');
		Object.assign(this.nodes[id], patch, { status });
		const parent = this.top;
		if (parent) parent.status = 'running';
		return id;
	}

	/** The running call returns `value`. */
	ret(value?: string | number, patch: Partial<CallNode> = {}): number {
		return this.exit('returned', { value, ...patch });
	}

	/** The running call is cut off (bound / feasibility check failed). */
	prune(reason?: string, patch: Partial<CallNode> = {}): number {
		return this.exit('pruned', { ...(reason !== undefined ? { sub: reason } : {}), ...patch });
	}

	/** The running call is answered from the memo table. */
	memoHit(value: string | number, patch: Partial<CallNode> = {}): number {
		return this.exit('memo', { value, ...patch });
	}

	/** Change the running call's text (e.g. merge sort shows the merged array). */
	update(patch: Partial<CallNode>) {
		const t = this.top;
		if (t) Object.assign(t, patch);
	}

	snapshot(): RecursionTreeState {
		return {
			nodes: this.nodes.map((n) => ({ ...n })),
			stack: [...this.stack],
			memo: this.memo ? { ...this.memo, keys: [...this.memo.keys], values: [...this.memo.values] } : undefined,
			note: this.note,
		};
	}
}

/** Marks a state shows, for the legend. */
export function marksIn(s: RecursionTreeState): Mark[] {
	const out = new Set<Mark>();
	for (const n of s.nodes) {
		const m = markOf(n);
		if (m) out.add(m);
	}
	if (s.memo?.write !== undefined && s.memo.write !== null) out.add('active');
	if (s.memo?.hit !== undefined && s.memo.hit !== null) out.add('candidate');
	return [...out];
}
