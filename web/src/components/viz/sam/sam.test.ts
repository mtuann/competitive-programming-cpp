import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import { EXAMPLE_STRING, extractCode, lineOf, messages, parseInput, run, type SamNode } from './sam';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/strings/suffix-automaton.cpp', import.meta.url)),
	'utf8',
);
const code = extractCode(template);

function rng(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s / 2 ** 31;
	};
}
const randomString = (r: () => number, n: number, alpha: string) =>
	Array.from({ length: n }, () => alpha[Math.floor(r() * alpha.length)]).join('');

function distinctBrute(s: string) {
	const set = new Set<string>();
	for (let i = 0; i < s.length; i++) for (let j = i + 1; j <= s.length; j++) set.add(s.slice(i, j));
	return set.size;
}
function accepts(nodes: SamNode[], t: string) {
	let v = 0;
	for (const c of t) {
		const u = nodes[v].next[c];
		if (u === undefined) return -1;
		v = u;
	}
	return v;
}

describe('suffix automaton visualizer model', () => {
	it('code panel lines come from the real template', () => {
		for (const needle of [
			'st[cur].len = st[last].len + 1',
			'st[p].next[c] = cur;',
			'st[cur].link = 0;',
			'int q = st[p].next[c]',
			'st[cur].link = q;',
			'st[clone].len = st[p].len + 1',
			'st[p].next[c] = clone',
			'st[cur].link = clone',
			'last = cur;',
		]) {
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('example abaabb has exactly one clone and stays within step bounds', () => {
		const steps = collect(run(EXAMPLE_STRING, code));
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		const final = steps.at(-1)!.state;
		expect(final.nodes.filter((n) => n.isClone)).toHaveLength(1);
		expect(steps.filter((s) => s.msg === 'clone')).toHaveLength(1);
	});

	it('the automaton accepts exactly the substrings and counts them correctly', () => {
		const r = rng(11);
		for (let t = 0; t < 150; t++) {
			const s = randomString(r, 1 + Math.floor(r() * 10), t % 2 ? 'ab' : 'abc');
			const steps = collect(run(s, code));
			const final = steps.at(-1)!.state;
			expect(final.nodes.length).toBeLessThanOrEqual(Math.max(2 * s.length - 1, 2));
			let distinct = 0;
			for (let v = 1; v < final.nodes.length; v++) distinct += final.nodes[v].len - final.nodes[final.nodes[v].link].len;
			expect(distinct, s).toBe(distinctBrute(s));
			expect(steps.at(-1)!.vars!.distinct).toBe(distinctBrute(s));
			// every substring is accepted and lands in a state whose len >= its length; longest is consistent
			for (let i = 0; i < s.length; i++)
				for (let j = i + 1; j <= s.length; j++) {
					const v = accepts(final.nodes, s.slice(i, j));
					expect(v).toBeGreaterThan(0);
					expect(final.nodes[v].len).toBeGreaterThanOrEqual(j - i);
				}
			for (const n of final.nodes) {
				expect(n.longest.length).toBe(n.len);
				if (n.id) expect(accepts(final.nodes, n.longest)).toBe(n.id);
			}
			// terminal states accept exactly the suffixes
			const term = new Set(final.terminal);
			for (let i = 0; i <= s.length; i++) expect(term.has(accepts(final.nodes, s.slice(i)))).toBe(true);
		}
	});

	it('validates input', () => {
		expect(parseInput(' abaabb ')).toBe('abaabb');
		expect(parseInput('')).toBeNull();
		expect(parseInput('ab1')).toBeNull();
		expect(parseInput('a'.repeat(11))).toBeNull();
	});

	it('every step message exists in both languages and is fully interpolated', () => {
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
		const r = rng(5);
		const cases = [EXAMPLE_STRING, 'banana', 'aaaa', 'abcbc'];
		for (let t = 0; t < 30; t++) cases.push(randomString(r, 1 + Math.floor(r() * 10), 'ab'));
		for (const s of cases)
			for (const step of collect(run(s, code)))
				for (const lang of ['en', 'vi'] as const) {
					const tpl = messages[lang][step.msg];
					expect(tpl, step.msg).toBeTruthy();
					expect(format(tpl, { ...step.vars, ...step.args }), step.msg).not.toMatch(/\{\w+\}/);
				}
	});
});
