import { describe, expect, it } from 'vitest';
import template from '../../../../../templates/strings/eertree.cpp?raw';
import { collect, format } from '../kit/types';
import { EXAMPLE_STRING, extractCode, lineOf, messages, parseInput, run, type EerState } from './eertree';

const CODE = extractCode(template);
const final = (s: string): EerState => collect(run(s, CODE)).at(-1)!.state;

describe('eertree code panel', () => {
	it('keeps the lines the player highlights', () => {
		for (const needle of [
			'int pos = static_cast<int>(s.size()) - 1;',
			'int cur = get_link(last, pos);',
			'if (tree[cur].next[x] != -1) {',
			'tree.push_back(Node(tree[cur].len + 2));',
			'tree[now].link = 1;',
			'tree[now].link = tree[get_link(tree[cur].link, pos)].next[x];',
			'tree[now].depth = tree[tree[now].link].depth + 1;',
			'last = now;',
		])
			expect(lineOf(CODE, needle), needle).toBeGreaterThan(0);
	});

	it('stops before build()', () => {
		expect(CODE.startsWith('struct Eertree')).toBe(true);
		expect(CODE).not.toContain('void build');
	});
});

describe('input', () => {
	it('accepts up to ten lowercase letters', () => {
		expect(parseInput(' ABa ')).toBe('aba');
		expect(parseInput('ab1')).toBeNull();
		expect(parseInput('abcdefghijk')).toBeNull();
		expect(parseInput('')).toBeNull();
	});
});

describe('the model of "abaabab"', () => {
	const st = final(EXAMPLE_STRING);

	it('has two roots plus one node per distinct palindrome', () => {
		expect(st.nodes.length).toBe(9);
		expect(st.nodes[0].len).toBe(-1);
		expect(st.nodes[1].len).toBe(0);
		expect(st.nodes.slice(2).map((n) => n.pal).sort()).toEqual(['a', 'aa', 'aba', 'abaaba', 'b', 'baab', 'bab']);
	});

	it('links every palindrome to its longest proper palindromic suffix', () => {
		const by = Object.fromEntries(st.nodes.map((n) => [n.pal, n]));
		expect(by['abaaba'].link).toBe(by['aba'].id);
		expect(by['baab'].link).toBe(by['b'].id);
		expect(by['bab'].link).toBe(by['b'].id);
		expect(by['aa'].link).toBe(by['a'].id);
		expect(by['a'].link).toBe(1);
		for (const n of st.nodes.slice(2)) expect(st.nodes[n.link].len).toBeLessThan(n.len);
	});

	it('ends on the palindrome "bab", which has two palindromic suffixes', () => {
		expect(st.nodes[st.last].pal).toBe('bab');
		expect(st.nodes[st.last].depth).toBe(2); // "bab" and "b"
	});

	it('counts depth as the number of palindromic suffixes', () => {
		const by = Object.fromEntries(st.nodes.map((n) => [n.pal, n]));
		expect(by['abaaba'].depth).toBe(3); // abaaba, aba, a
		expect(by['baab'].depth).toBe(2); // baab, b
		expect(by['a'].depth).toBe(1);
	});
});

describe('the last append of "abaabab"', () => {
	const steps = collect(run(EXAMPLE_STRING, CODE));
	const tail = steps.filter((s) => (s.state.done === 6 || s.msg === 'done') && s.msg !== 'start');

	it('walks 7 → 4 → 2 before it can wrap', () => {
		const walk = tail.find((s) => s.msg === 'walk')!;
		expect(walk.state.walk).toEqual([7, 4, 2]);
		expect(walk.state.cur).toBe(2);
	});

	it('creates exactly one node, "bab"', () => {
		const create = tail.find((s) => s.msg === 'create')!;
		expect(create.state.created).toBe(8);
		expect(create.state.nodes[8].pal).toBe('bab');
		expect(create.state.nodes[8].len).toBe(3);
	});

	it('finds the suffix link with a second walk 1 → 0', () => {
		const link = tail.find((s) => s.msg === 'linkWalk')!;
		expect(link.state.walk2).toEqual([1, 0]);
		expect(link.state.nodes[8].link).toBe(3);
		expect(link.state.nodes[3].pal).toBe('b');
	});
});

describe('an append that creates nothing', () => {
	it('reuses a node on the last letter of "aababbaa"', () => {
		const steps = collect(run('aababbaa', CODE));
		const reuse = steps.filter((s) => s.msg === 'reuse');
		expect(reuse.length).toBe(1);
		expect(reuse[0].state.done).toBe(7);
		expect(reuse[0].state.nodes[reuse[0].state.reused!].pal).toBe('aa');
		expect(final('aababbaa').nodes.length).toBe(9); // 7 palindromes, not 8
	});
});

describe('sizes', () => {
	it('never exceeds n + 2 nodes', () => {
		for (const s of ['a', 'aa', 'aba', 'abcdef', 'zzzzzzzz', 'abaabab', 'aababbaa'])
			expect(final(s).nodes.length).toBeLessThanOrEqual(s.length + 2);
	});

	it('reaches n + 2 on a single repeated letter', () => {
		expect(final('aaaaaa').nodes.length).toBe(8);
	});
});

describe('messages', () => {
	it('fills every placeholder of every caption', () => {
		for (const step of collect(run(EXAMPLE_STRING, CODE)))
			for (const lang of ['en', 'vi'] as const) expect(format(messages[lang][step.msg], { ...step.vars, ...step.args })).not.toMatch(/[{}]/);
	});
	it('has both languages for every key the run emits', () => {
		const keys = new Set(collect(run('aababbaa', CODE)).map((s) => s.msg));
		for (const k of keys) {
			expect(messages.en[k], `en.${k}`).toBeTruthy();
			expect(messages.vi[k], `vi.${k}`).toBeTruthy();
		}
	});
});
