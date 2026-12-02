import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { collect, format } from '../kit/types';
import { EXAMPLE_PATTERNS, EXAMPLE_TEXT, bruteMatches, codeFor, lineOf, messages, parseInput, run, sortMatches } from './aho';

const template = readFileSync(
	fileURLToPath(new URL('../../../../../templates/strings/aho-corasick.cpp', import.meta.url)),
	'utf8',
);
const code = codeFor(template);

function rng(seed: number) {
	let s = seed;
	return () => {
		s = (s * 1103515245 + 12345) % 2 ** 31;
		return s / 2 ** 31;
	};
}
const word = (r: () => number, max: number, alpha = 'ab') =>
	Array.from({ length: 1 + Math.floor(r() * max) }, () => alpha[Math.floor(r() * alpha.length)]).join('');

/** Longest proper suffix of s that is a prefix of some pattern. */
function bruteLink(prefix: string, patterns: string[]) {
	for (let k = 1; k < prefix.length; k++) {
		const suf = prefix.slice(k);
		if (patterns.some((p) => p.startsWith(suf))) return suf;
	}
	return '';
}

describe('aho-corasick visualizer model', () => {
	it('code panel lines come from the real template', () => {
		for (const needle of [
			'trie[v].next[c] = static_cast<int>(trie.size())',
			'trie[v].out++',
			'trie[u].link = 0',
			'q.pop()',
			'trie[v].out += trie[trie[v].link].out',
			'trie[u].link = trie[trie[v].link].next[c]',
			'trie[v].next[c] = trie[trie[v].link].next[c]',
		]) {
			expect(lineOf(template, needle), needle).toBeGreaterThan(0);
			expect(lineOf(code, needle), needle).toBeGreaterThan(0);
		}
	});

	it('example: classic he/she/his/hers on "ushers"', () => {
		const steps = collect(run(EXAMPLE_PATTERNS, EXAMPLE_TEXT, code));
		expect(steps.length).toBeGreaterThanOrEqual(8);
		expect(steps.length).toBeLessThanOrEqual(80);
		const final = steps.at(-1)!.state;
		const byPrefix = new Map(final.nodes.map((n) => [n.prefix, n]));
		expect(final.nodes[byPrefix.get('she')!.link!].prefix).toBe('he');
		expect(final.nodes[byPrefix.get('hers')!.link!].prefix).toBe('s');
		expect(sortMatches(final.matches).map((m) => m.word)).toEqual(['she', 'he', 'hers']);
	});

	it('links and matches agree with brute force on random inputs', () => {
		const r = rng(7);
		for (let t = 0; t < 200; t++) {
			const patterns = [...new Set(Array.from({ length: 1 + Math.floor(r() * 4) }, () => word(r, 4)))];
			const text = word(r, 12, 'abc');
			const final = collect(run(patterns, text, code)).at(-1)!.state;
			for (const n of final.nodes) {
				if (n.id === 0) continue;
				expect(final.nodes[n.link!].prefix, n.prefix).toBe(bruteLink(n.prefix, patterns));
			}
			expect(sortMatches(final.matches)).toEqual(sortMatches(bruteMatches(patterns, text)));
		}
	});

	it('validates input', () => {
		expect(parseInput('he, she', 'ushers')).not.toBeNull();
		expect(parseInput('', 'abc')).toBeNull();
		expect(parseInput('He1', 'abc')).toBeNull();
		expect(parseInput('a', 'x'.repeat(13))).toBeNull();
		expect(parseInput('abcdef,ghijkl,mnopqr,stuvwx', 'abc')).toBeNull();
	});

	it('every step message exists in both languages and is fully interpolated', () => {
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
		const r = rng(3);
		const cases: [string[], string][] = [[EXAMPLE_PATTERNS, EXAMPLE_TEXT], [['a', 'aa', 'b'], 'xaab']];
		for (let t = 0; t < 30; t++) cases.push([[word(r, 3), word(r, 3)], word(r, 8, 'abc')]);
		for (const [p, text] of cases) {
			for (const s of collect(run(p, text, code))) {
				for (const lang of ['en', 'vi'] as const) {
					const tpl = messages[lang][s.msg];
					expect(tpl, s.msg).toBeTruthy();
					expect(format(tpl, { ...s.vars, ...s.args }), s.msg).not.toMatch(/\{\w+\}/);
				}
			}
		}
	});
});
