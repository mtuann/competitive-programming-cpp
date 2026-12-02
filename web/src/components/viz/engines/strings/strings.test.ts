import { describe, expect, it } from 'vitest';
import { seeded, stepsOf, type EngineDemo } from '../../kit/stepper/demo';
import { checkDemoContract, checkErrors } from '../../kit/stepper/demo-contract';
import { strErrors, strLabels } from './labels';
import { strDemos } from './demos';
import { HASH_CODE, HASH_LINES, hashDemo, type HashInput } from './demos/hash';
import { KMP_CODE, KMP_LINES, kmpSearchDemo } from './demos/kmp';
import { PREFIX_CODE, PREFIX_LINES, prefixDemo } from './demos/prefix';
import { TRIE_CODE, TRIE_LINES, trieDemo, type TrieInput } from './demos/trie';
import { Z_CODE, Z_COMPARE_CODE, Z_COMPARE_LINES, Z_LINES, zCompareDemo, zDemo } from './demos/z';
import { randomWord } from './demos/common';
import {
	U64,
	bruteMatches,
	brutePrefix,
	directHash,
	getHash,
	kmpSearch,
	layoutFrame,
	naiveZ,
	prefixFunction,
	prefixHashes,
	zFunction,
	TrieModel,
	type StrFrame,
} from './types';

const last = <I,>(demo: EngineDemo<I, StrFrame>, input: I) => stepsOf(demo, input, 'en').at(-1)!.state;

/** Seeded strings over small alphabets, plus all-equal and periodic ones. */
function corpus(seed: number, count: number, maxLen = 16): string[] {
	const rnd = seeded(seed);
	const out: string[] = [];
	for (let n = 1; n <= maxLen; n += 1) {
		out.push('a'.repeat(n));
		out.push('ab'.repeat(n).slice(0, n));
		out.push('aab'.repeat(n).slice(0, n));
		out.push('abcab'.repeat(n).slice(0, n));
	}
	for (let k = 0; k < count; k += 1) {
		const n = 1 + Math.floor(rnd() * maxLen);
		out.push(randomWord(rnd, n, ['ab', 'abc', 'a', 'abcd'][k % 4]));
	}
	return out;
}

/** Z by definition (z[0] = 0 like the template). */
const bruteZ = (s: string) => [...s].map((_, i) => (i === 0 ? 0 : [...s.slice(i)].findIndex((c, k) => c !== s[k]) === -1 ? s.length - i : [...s.slice(i)].findIndex((c, k) => c !== s[k])));

describe('strings: reference algorithms vs brute force', () => {
	const words = corpus(11, 400);
	it('prefix function = brute force, comparisons ≤ 2n', () => {
		for (const s of words) {
			const { pi, comparisons } = prefixFunction(s);
			expect(pi, s).toEqual(brutePrefix(s));
			expect(comparisons, s).toBeLessThanOrEqual(2 * s.length);
		}
	});
	it('Z-function = brute force and naive, comparisons ≤ 2n', () => {
		for (const s of words) {
			const { z, comparisons } = zFunction(s);
			expect(z, s).toEqual(bruteZ(s));
			expect(naiveZ(s).z, s).toEqual(z);
			expect(comparisons, s).toBeLessThanOrEqual(2 * s.length);
		}
	});
	it('KMP matches = brute force (overlapping), comparisons ≤ 2n', () => {
		const rnd = seeded(5);
		for (const text of words) {
			for (let k = 0; k < 3; k += 1) {
				const m = 1 + Math.floor(rnd() * 4);
				const pat = k === 0 && text.length >= m ? text.slice(0, m) : randomWord(rnd, m, 'ab');
				const { pos, comparisons } = kmpSearch(text, pat);
				expect(pos, `${text} / ${pat}`).toEqual(bruteMatches(text, pat));
				expect(comparisons).toBeLessThanOrEqual(2 * text.length);
			}
		}
	});
	it('rolling hash: get(l, r) = direct hash; equal substrings ⇒ equal hash; mod 2^64 separates all substrings here', () => {
		const params = [
			{ base: 911382323n, mod: U64 },
			{ base: 31n, mod: 1_000_000_007n },
			{ base: 31n, mod: 61n },
		];
		for (const s of words.slice(0, 160)) {
			for (const p of params) {
				const h = prefixHashes(s, p);
				const seen = new Map<string, bigint>();
				const byHash = new Map<bigint, string>();
				for (let l = 0; l < s.length; l += 1) {
					for (let r = l + 1; r <= s.length; r += 1) {
						const sub = s.slice(l, r);
						const v = getHash(h, l, r, p);
						expect(v).toBe(directHash(sub, p));
						expect(v >= 0n && v < p.mod).toBe(true);
						if (seen.has(sub)) expect(v).toBe(seen.get(sub));
						seen.set(sub, v);
						if (p.mod === U64) {
							const tag = BigInt(r - l) * U64 + v; // same length only
							if (byHash.has(tag)) expect(byHash.get(tag)).toBe(sub);
							byHash.set(tag, sub);
						}
					}
				}
			}
		}
	});
	it('mod 2^64 reproduces unsigned long long overflow', () => {
		const p = { base: 911382323n, mod: U64 };
		const h = prefixHashes('abracadabra', p);
		expect(getHash(h, 0, 4, p)).toBe(getHash(h, 7, 11, p));
		// manual 64-bit wrap of the template's recurrence
		let x = 0n;
		for (const c of 'abracadabra') x = BigInt.asUintN(64, x * 911382323n + BigInt(c.charCodeAt(0) + 1));
		expect(h.pref[11]).toBe(x);
	});
	it('trie counters = brute force', () => {
		const rnd = seeded(9);
		for (let it = 0; it < 150; it += 1) {
			const ws = Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => randomWord(rnd, 1 + Math.floor(rnd() * 5), 'abc'));
			const t = new TrieModel();
			for (const w of ws) t.insert(w);
			for (const x of t.nodes) {
				const pre = t.word(x.id);
				expect(x.pass).toBe(ws.filter((w) => w.startsWith(pre)).length);
				expect(x.end).toBe(ws.filter((w) => w === pre).length);
			}
			expect(t.nodes.length).toBe(new Set(ws.flatMap((w) => Array.from({ length: w.length + 1 }, (_, k) => w.slice(0, k)))).size);
			for (let q = 0; q < 5; q += 1) {
				const w = randomWord(rnd, 1 + Math.floor(rnd() * 4), 'abc');
				expect(t.contains(w)).toBe(ws.includes(w));
			}
		}
	});
});

describe('strings: demos', () => {
	it('every demo passes the engine contract (8–120 steps, EN/VI keys, round trip, share hash)', () => {
		for (const demo of Object.values(strDemos)) checkDemoContract(expect, demo as EngineDemo<unknown, StrFrame>, { minSteps: 8, maxSteps: 120 });
	});
	it('labels and errors have the same keys in both languages', () => {
		expect(Object.keys(strLabels.vi).sort()).toEqual(Object.keys(strLabels.en).sort());
		expect(Object.keys(strErrors.vi).sort()).toEqual(Object.keys(strErrors.en).sort());
	});
	it('every code needle is found in its panel', () => {
		const tables: [string, Record<string, number>][] = [
			[PREFIX_CODE, PREFIX_LINES],
			[KMP_CODE, KMP_LINES],
			[Z_CODE, Z_LINES],
			[Z_COMPARE_CODE, Z_COMPARE_LINES],
			[HASH_CODE, HASH_LINES],
			[TRIE_CODE, TRIE_LINES],
		];
		for (const [code, lines] of tables) for (const [k, v] of Object.entries(lines)) expect(v, k).toBeGreaterThan(0), expect(v, k).toBeLessThanOrEqual(code.split('\n').length);
		expect(KMP_LINES.reset).toBeGreaterThan(KMP_LINES.found);
		// the panels are the real template functions
		expect(PREFIX_CODE).toContain('vector<int> prefix_function(const string &s)');
		expect(Z_CODE).toContain('vector<int> z_function(const string &s)');
		expect(TRIE_CODE).toContain('bool contains(const string &s) const');
	});
	it('prefix demo: final pi = brute force, comparisons ≤ 2n', () => {
		for (const s of corpus(3, 60).filter((w) => w.length >= 2)) {
			const r = last(prefixDemo, s).result!;
			expect(r.pi, s).toEqual(brutePrefix(s));
			expect(r.comparisons as number).toBeLessThanOrEqual(2 * s.length);
		}
	});
	it('KMP demo: match positions = brute force', () => {
		const rnd = seeded(4);
		for (let k = 0; k < 120; k += 1) {
			const input = kmpSearchDemo.random(rnd);
			expect(last(kmpSearchDemo, input).result!.pos, JSON.stringify(input)).toEqual(bruteMatches(input.text, input.pattern));
		}
		expect(last(kmpSearchDemo, { text: 'aaaaaaaaaaaaaaaaaaaa', pattern: 'aaa' }).result!.pos).toEqual(bruteMatches('a'.repeat(20), 'aaa'));
	});
	it('Z demos: final z = brute force; naive vs Z totals; Z work ≤ 2n', () => {
		for (const s of corpus(6, 60).filter((w) => w.length >= 2)) {
			const r = last(zDemo, s).result!;
			expect(r.z, s).toEqual(bruteZ(s));
			expect(r.comparisons as number).toBeLessThanOrEqual(2 * s.length);
			const c = last(zCompareDemo, s).result!;
			expect(c.z).toEqual(bruteZ(s));
			expect(c.naive).toBe(naiveZ(s).comparisons);
			expect(c.zWork).toBe(zFunction(s).comparisons);
		}
		const all = last(zCompareDemo, 'a'.repeat(16)).result!;
		expect(all.naive).toBe((15 * 16) / 2);
		expect(all.zWork as number).toBeLessThanOrEqual(32);
	});
	it('hash demo: equal hash is confirmed by a direct compare, collisions counted exactly', () => {
		const rnd = seeded(8);
		const inputs: HashInput[] = [hashDemo.example, ...Array.from({ length: 80 }, () => hashDemo.random(rnd))];
		for (const x of inputs) {
			const r = last(hashDemo, x).result!;
			let rep = 0;
			let col = 0;
			const subs = Array.from({ length: x.s.length - x.k + 1 }, (_, l) => x.s.slice(l, l + x.k));
			const hs = r.hashes as string[];
			for (let a = 0; a < subs.length; a += 1)
				for (let b = a + 1; b < subs.length; b += 1) {
					if (subs[a] === subs[b]) expect(hs[a]).toBe(hs[b]);
					if (hs[a] === hs[b]) subs[a] === subs[b] ? rep++ : col++;
				}
			expect([r.repeats, r.collisions], JSON.stringify(x)).toEqual([rep, col]);
		}
		const ex = last(hashDemo, hashDemo.example).result!;
		expect(ex.repeats).toBeGreaterThan(0);
		expect(ex.collisions).toBeGreaterThan(0);
	});
	it('trie demo: counters and search answers = brute force', () => {
		const rnd = seeded(12);
		const inputs: TrieInput[] = [trieDemo.example, ...Array.from({ length: 60 }, () => trieDemo.random(rnd))];
		for (const x of inputs) {
			const r = last(trieDemo, x).result!;
			for (const node of r.nodes as { word: string; pass: number; end: number }[]) {
				expect(node.pass).toBe(x.words.filter((w) => w.startsWith(node.word)).length);
				expect(node.end).toBe(x.words.filter((w) => w === node.word).length);
			}
			expect(r.found).toEqual(x.queries.map((q) => x.words.includes(q)));
		}
	});
	it('parse errors exist in both languages', () => {
		checkErrors(expect, prefixDemo, [{ s: '' }, { s: 'a' }, { s: 'ab1' }, { s: 'Abc' }, { s: 'a'.repeat(17) }]);
		checkErrors(expect, zDemo, [{ s: 'x y' }]);
		checkErrors(expect, kmpSearchDemo, [
			{ text: '', pattern: 'a' },
			{ text: 'abc', pattern: '' },
			{ text: 'ab', pattern: 'abc' },
			{ text: 'a'.repeat(21), pattern: 'a' },
			{ text: 'abc', pattern: 'a'.repeat(9) },
			{ text: 'ab-c', pattern: 'a' },
		]);
		const ok = { s: 'abcab', k: '2', base: '31', mod: '61' };
		checkErrors(expect, hashDemo, [
			{ ...ok, k: '0' },
			{ ...ok, k: '6' },
			{ ...ok, k: 'x' },
			{ ...ok, mod: '1' },
			{ ...ok, mod: '2^63' },
			{ ...ok, mod: '9999999999999999999' },
			{ ...ok, base: '61' },
			{ ...ok, base: '1' },
			{ ...ok, s: 'a' },
		]);
		expect(hashDemo.parse({ ...ok, mod: '2^64', base: '911382323' }).ok).toBe(true);
		checkErrors(expect, trieDemo, [
			{ words: '', queries: '' },
			{ words: 'a b c d e f g', queries: '' },
			{ words: 'abcdefg', queries: '' },
			{ words: 'ab', queries: 'a b c d' },
			{ words: 'ab', queries: 'A' },
		]);
	});
	it('layout: rows never overlap, pointers one past the end fit, shifted rows stay on the grid', () => {
		const L = layoutFrame([
			{ title: 't', values: [...'abababcababab'], brackets: [{ from: 0, to: 3, label: '#1' }, { from: 2, to: 5, label: '#2' }], pointers: [{ at: 13, label: 'r' }] },
			{ title: 'p', values: [...'abab'], offset: 9, shift: { label: 'shift 9' }, arcs: [{ from: 4, to: 2 }] },
			{ title: 'pi', values: [0, 0, 1, 2], offset: 9, indexBase: null },
		]);
		expect(L.cols).toBe(14);
		for (let k = 1; k < L.rows.length; k += 1) expect(L.rows[k].titleY).toBeGreaterThan(L.rows[k - 1].bottom);
		expect(L.x(13) + L.cellW).toBeLessThanOrEqual(L.width);
		expect(L.rows[0].brackets.map((b) => b.level)).toEqual([0, 1]);
		// 20 characters stay ≥ 26 px per cell (scrolls at 390 px instead of shrinking below 0.8)
		const wide = layoutFrame([{ values: [...'a'.repeat(20)] }]);
		expect(wide.cellW).toBeGreaterThanOrEqual(26);
	});
});
