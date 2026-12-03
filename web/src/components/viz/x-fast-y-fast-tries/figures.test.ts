import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { brute, L, xfastDemo, xfastSteps, type Op, type XFastInput, type XFrame } from './model';
import { EXAMPLE, frames, runXFast } from './figures';

/** After a completed operation: the stored prefixes are exactly the prefixes of the keys, each with its true min..max. */
function checkTable(f: XFrame, w: number) {
	const expect_ = new Map<string, [number, number]>();
	for (const k of f.keys)
		for (let d = 0; d < w; d++) {
			const lab = d === 0 ? 'ε' : (k >> (w - d)).toString(2).padStart(d, '0');
			const cur = expect_.get(lab);
			expect_.set(lab, cur ? [Math.min(cur[0], k), Math.max(cur[1], k)] : [k, k]);
		}
	const got = new Map<string, string>();
	for (const p of f.table.slice(0, w)) for (const c of p.items) got.set(c.text, c.sub!);
	expect(got.size).toBe(expect_.size);
	for (const [lab, [a, b]] of expect_) expect(got.get(lab), lab).toBe(`${a}..${b}`);
	expect(f.table[w].items.map((c) => Number(c.text))).toEqual(f.keys);
	expect(f.entries).toBe(expect_.size + f.keys.length);
	expect(f.links.length).toBe(Math.max(0, f.keys.length - 1));
}

describe('x-fast trie visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, xfastDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, xfastDemo, [
			{ w: '6', ops: '+1' },
			{ w: 'x', ops: '+1' },
			{ w: '4', ops: '' },
			{ w: '4', ops: '+16' },
			{ w: '3', ops: '+8' },
			{ w: '4', ops: '*3' },
			{ w: '4', ops: '>3 ' },
			{ w: '4', ops: Array.from({ length: 13 }, (_, i) => `+${i}`).join(' ') },
		]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('answers and keys agree with a brute force; the table is exact after every operation; probes ≤ ceil(log2 W)', () => {
		const rnd = seeded(11);
		const kinds = ['+', '+', '-', '>=', '<='] as const;
		for (let round = 0; round < 500; round += 1) {
			const w = 3 + Math.floor(rnd() * 3);
			const n = 1 + Math.floor(rnd() * 12);
			const ops: Op[] = Array.from({ length: n }, () => ({ t: kinds[Math.floor(rnd() * kinds.length)], x: Math.floor(rnd() * (1 << w)) }));
			const input: XFastInput = { w, ops };
			const st = collect(xfastSteps(input, 'en'), 3000);
			const b = brute(input);
			expect(st.at(-1)!.state.keys, JSON.stringify(input)).toEqual(b.keys);
			const answers = st.filter((s) => ['emptyQuery', 'hit', 'ngMin', 'ngStep', 'plMax', 'plStep'].includes(s.msg)).map((s) => (s.vars!.ans === 'NONE' ? null : Number(s.vars!.ans)));
			expect(answers, JSON.stringify(input)).toEqual(b.answers);
			for (const s of st) {
				expect(s.state.probes).toBeLessThanOrEqual(Math.ceil(Math.log2(w)));
				if (s.msg === 'opDone') checkTable(s.state, w);
			}
		}
	});

	it('the numbers the page prints', () => {
		const f = frames();
		const st = runXFast();
		expect(f.count).toBe(46);
		expect(EXAMPLE.ops.length).toBe(7);
		const ov = st[f.overview].state;
		expect(ov.keys).toEqual([3, 5, 9, 12]);
		expect(ov.entries).toBe(15); // 11 prefixes + 4 keys, against the bound n W + n = 20
		expect(ov.nodes.filter((n) => !n.id.startsWith('4:')).map((n) => `${n.label} ${n.sub}`)).toEqual([
			'ε 3..12', '0 3..5', '00 3..3', '001 3..3', '01 5..5', '010 5..5', '1 9..12', '10 9..9', '100 9..9', '11 12..12', '110 12..12',
		]);
		// insert(5): level 2 ("01") is missing, level 1 ("0") is stored, the next bit is 1: p = 3, s = 9
		expect(st[f.insProbe].vars).toMatchObject({ lo: 0, hi: 4, mid: 2 });
		expect(st[f.insSide].vars).toMatchObject({ x: 5, p: '3', s: '9' });
		expect(st[f.insSide].state.probes).toBe(2);
		expect(st[f.insPrefixes].args).toMatchObject({ created: 2, widened: 1, same: 1 });
		// erase(9): 10 and 100 are dropped, 1 narrows from 9..12 to 12..12, the root keeps 3..12
		expect(st[f.erase].args).toMatchObject({ dropped: 2, narrowed: 1, same: 1 });
		expect(st[f.erase].state.entries).toBe(12);
		expect(st[f.erase].state.nodes.find((n) => n.label === '1')!.sub).toBe('12..12');
		// next_ge(6): 01 stored, 011 missing, deepest 01 (5..5), bit 1 missing -> next of 5 = 12
		expect(st[f.ngProbe].vars).toMatchObject({ lo: 2, hi: 4, mid: 3 });
		expect(st[f.ngAnswer].vars).toMatchObject({ x: 6, d: 2, ans: '12' });
		// prev_le(11): 10 missing, 1 stored (12..12), bit 0 missing -> prev of 12 = 5
		expect(st[f.plAnswer].vars).toMatchObject({ x: 11, d: 1, ans: '5' });
		expect(st[f.plAnswer].state.probes).toBe(2);
	});
});
