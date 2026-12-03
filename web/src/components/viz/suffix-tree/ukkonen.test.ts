import { describe, expect, test } from 'vitest';
import template from '../../../../../templates/strings/suffix-tree.cpp?raw';
import { collect, format } from '../kit/types';
import { aggregates, buildTree, depths, extractCode, isLeaf, lineOf, locate, messages, run, TERM, validPattern, validText } from './ukkonen';

const CODE = extractCode(template);

function rand(seed: number) {
	let x = seed >>> 0 || 1;
	return () => {
		x ^= x << 13;
		x ^= x >>> 17;
		x ^= x << 5;
		return (x >>> 0) / 4294967296;
	};
}

describe('Suffix Tree visualizer model', () => {
	test('every line the model highlights exists in the code panel, exactly once', () => {
		for (const needle of [
			'for (int i = 0; i < n; ++i) extend(i);',
			'ptr = next_ptr;',
			'int mid = split(ptr);',
			't.push_back(Node(i, n, mid));',
			'ptr.v = get_link(mid);',
			'if (mid == 0) break;',
			'finalize();',
			'int v = 0, i = 0, k = (int)p.size();',
			'v = to;',
			'if (to == -1) return -1;',
			'if (s[j] != p[i]) return -1;',
			'return v;',
		]) {
			expect(lineOf(CODE, needle), needle).toBeGreaterThan(0);
			expect(CODE.split('\n').filter((l) => l.includes(needle)).length, needle).toBe(1);
		}
	});

	test('the tree matches a brute force on random texts: leaves = suffixes, branching, links', () => {
		const r = rand(7);
		for (let it = 0; it < 300; it++) {
			const sigma = 1 + Math.floor(r() * 3);
			const m = Math.floor(r() * 14);
			let text = '';
			for (let i = 0; i < m; i++) text += String.fromCharCode(97 + Math.floor(r() * sigma));
			const s = text + TERM;
			const n = s.length;
			const t = buildTree(text);
			const d = depths(t);
			expect(t.length).toBeLessThanOrEqual(2 * n);
			const labelOf = (v: number): string => (v === 0 ? '' : labelOf(t[v].par) + s.slice(t[v].l, t[v].r));
			const leafLabels = t.filter((_, v) => isLeaf(t, v, n)).map((x) => labelOf(x.id)).sort();
			const suffixes = Array.from({ length: n }, (_, i) => s.slice(i)).sort();
			expect(leafLabels).toEqual(suffixes);
			for (let v = 1; v < t.length; v++) {
				expect(d[v]).toBe(labelOf(v).length);
				if (!isLeaf(t, v, n)) {
					expect(t[v].next.size).toBeGreaterThanOrEqual(2);
					expect(labelOf(t[v].link)).toBe(labelOf(v).slice(1));
				}
			}
			const agg = aggregates(t, n);
			const subs = new Set<string>();
			for (let i = 0; i < m; i++) for (let j = i + 1; j <= m; j++) subs.add(text.slice(i, j));
			for (const p of subs) {
				const v = locate(t, s, p);
				expect(v).toBeGreaterThan(0);
				expect(agg.first[v]).toBe(text.indexOf(p));
				let c = 0;
				for (let i = 0; i + p.length <= m; i++) if (text.startsWith(p, i)) c++;
				expect(agg.leaves[v]).toBe(c);
			}
			expect(locate(t, s, 'z')).toBe(-1);
		}
	});

	test('the run builds the same tree and every message key appears in both languages', () => {
		const seen = new Set<string>();
		for (const [text, p] of [
			['abab', 'ba'],
			['abab', 'ab'],
			['aybabtu', 'bab'],
			['aybabtu', 'abc'],
			['aybabtu', 'ac'],
			['abcabxabcd', 'abx'],
			['aaaa', 'aaaaa'],
			['abaa', 'aa'], // phase 3 reuses the suffix link of an existing node (linkOld)
		]) {
			const steps = collect(run(text, p, CODE));
			for (const st of steps) {
				seen.add(st.msg);
				for (const lang of ['en', 'vi'] as const) {
					const msg = format(messages[lang][st.msg], { ...st.vars, ...st.args });
					expect(msg, st.msg).not.toMatch(/\{[a-z0-9]+\}/i);
				}
				expect(st.line, st.msg).toBeGreaterThan(0);
			}
			const built = steps.find((x) => x.msg === 'built')!.state.nodes;
			expect(built.map((x) => [x.l, x.r, x.par])).toEqual(buildTree(text).map((x) => [x.l, x.r, x.par]));
		}
		expect([...seen].sort()).toEqual(Object.keys(messages.en).sort());
		expect(Object.keys(messages.vi).sort()).toEqual(Object.keys(messages.en).sort());
	});

	test('the worked example abab: 22 steps, one split in phase 4 and one made by get_link', () => {
		const steps = collect(run('abab', 'ba', CODE));
		expect(steps).toHaveLength(22);
		expect(steps.filter((x) => x.msg === 'stop').map((x) => x.vars!.i)).toEqual([2, 3]);
		const split = steps.find((x) => x.msg === 'split')!;
		expect(split.vars).toMatchObject({ i: 4, mid: 3, leaf: 4 });
		const ls = steps.find((x) => x.msg === 'linkSplit')!;
		expect(ls.vars).toMatchObject({ mid: 3, to: 5 });
		const q = steps.at(-1)!;
		expect(q.msg).toBe('qmid');
		expect(q.vars).toMatchObject({ v: 2, first: 1, count: 1 });
	});

	test('input validation', () => {
		expect(validText('abab')).toBe(true);
		expect(validText('')).toBe(false);
		expect(validText('abcdefghijklm')).toBe(false);
		expect(validText('ab{')).toBe(false);
		expect(validPattern('ba')).toBe(true);
		expect(validPattern('B')).toBe(false);
	});
});
