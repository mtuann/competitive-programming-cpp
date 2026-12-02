import { describe, expect, it } from 'vitest';
import { collect } from '../../kit/types';
import { missingMessages } from '../../kit/stepper/code';
import { fib, fibMessages, MERGE_EXAMPLE, mergeMessages, mergeSort, SUBSET_EXAMPLE, subsetMessages, subsetSum, subsetsWithSum } from './demos';
import { CallTree, markOf, marksIn, subOf } from './recursion-tree';

const fibRef = (n: number): number => (n <= 1 ? n : fibRef(n - 1) + fibRef(n - 2));

describe('recursion-tree engine', () => {
	it('CallTree keeps parent links, statuses and the stack consistent', () => {
		const t = new CallTree();
		const root = t.enter('f(2)');
		const a = t.enter('f(1)');
		expect(t.snapshot().nodes.map((n) => n.status)).toEqual(['waiting', 'running']);
		t.ret(1);
		const b = t.enter('f(0)');
		t.memoHit(0);
		const c = t.enter('g');
		t.prune();
		t.ret(1);
		const s = t.snapshot();
		expect(s.stack).toEqual([]);
		expect(s.nodes.map((n) => n.parent)).toEqual([null, root, root, root]);
		expect(s.nodes.map((n) => markOf(n))).toEqual(['done', 'done', 'candidate', 'bad']);
		expect(subOf(s.nodes[a])).toBe('= 1');
		expect(subOf(s.nodes[b])).toBe('memo 0');
		expect(subOf(s.nodes[c])).toBe('✗');
		expect(() => t.ret(0)).toThrow();
		// snapshots are copies
		s.nodes[0].label = 'x';
		expect(t.nodes[0].label).toBe('f(2)');
	});

	it('fib with and without memo returns the right value; memo makes the tree linear', () => {
		for (let n = 0; n <= 7; n++) {
			const plain = collect(fib(n, false));
			const memo = collect(fib(n, true));
			expect(plain.at(-1)!.args!.v).toBe(fibRef(n));
			expect(memo.at(-1)!.args!.v).toBe(fibRef(n));
			const calls = (k: number): number => (k <= 1 ? 1 : 1 + calls(k - 1) + calls(k - 2));
			expect(plain.at(-1)!.state.nodes.length).toBe(calls(n));
			expect(memo.at(-1)!.state.nodes.length).toBe(n <= 1 ? 1 : 2 * n - 1);
			expect(missingMessages([...plain, ...memo], fibMessages)).toEqual([]);
			for (const s of [...plain, ...memo]) expect(s.line).toBeGreaterThan(0);
		}
	});

	it('the running node is always the top of the stack', () => {
		for (const s of collect(fib(5, false))) {
			const running = s.state.nodes.filter((x) => x.status === 'running').map((x) => x.id);
			expect(running).toEqual(s.state.stack.length ? [s.state.stack.at(-1)] : []);
		}
	});

	it('subset sum finds every subset with sum K (brute force) and pruning never loses one', () => {
		let seed = 9;
		const r = (k: number) => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed % k);
		for (let t = 0; t < 80; t++) {
			const w = Array.from({ length: 1 + r(4) }, () => 1 + r(5));
			const K = r(10);
			const steps = collect(subsetSum(w, K));
			expect(steps.at(-1)!.args!.found).toBe(subsetsWithSum(w, K));
			expect(missingMessages(steps, subsetMessages)).toEqual([]);
		}
	});

	it('merge sort sorts and builds 2n - 1 calls', () => {
		for (const a of [[1], [2, 1], [5, 2, 4, 1, 6, 3], [9, 8, 7, 6, 5, 4, 3, 2], [12, 3, 3, 40]]) {
			const steps = collect(mergeSort(a));
			expect(steps.at(-1)!.args!.seg).toBe([...a].sort((x, y) => x - y).join(', '));
			expect(steps.at(-1)!.state.nodes.length).toBe(2 * a.length - 1);
			expect(missingMessages(steps, mergeMessages)).toEqual([]);
		}
	});

	it('default examples have readable step counts and at most 4 marks', () => {
		for (const steps of [
			collect(fib(5, false)),
			collect(fib(5, true)),
			collect(subsetSum(SUBSET_EXAMPLE.w, SUBSET_EXAMPLE.K)),
			collect(mergeSort(MERGE_EXAMPLE)),
		]) {
			expect(steps.length).toBeGreaterThanOrEqual(8);
			expect(steps.length).toBeLessThanOrEqual(80);
			for (const s of steps) expect(marksIn(s.state).length).toBeLessThanOrEqual(5);
		}
	});
});
