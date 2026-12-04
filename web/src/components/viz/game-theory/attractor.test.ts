import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { collect } from '../kit/types';
import type { GraphInput } from '../engines/graph-algo/types';
import { ATTR_CODE, attractorDef, attractorFigures, attractorSteps, buchiWin, chargingOf, EXAMPLE, messages, ownerOf } from './attractor';

const rng = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

/** Brute force: Arezou wins from s when some positional choice of hers beats every positional choice of Borzou
 * (the cycle the train ends on has a charging station). Buchi games are positionally determined. */
function bruteWin(g: GraphInput): number[] {
	const n = g.n;
	const adj: number[][] = Array.from({ length: n }, () => []);
	for (const e of g.edges) adj[e.u].push(e.v);
	const mine = [...Array(n).keys()].filter((v) => ownerOf(v) === 1);
	const theirs = [...Array(n).keys()].filter((v) => ownerOf(v) === 0);
	const count = (vs: number[]) => vs.reduce((c, v) => c * adj[v].length, 1);
	const win = Array(n).fill(0);
	const nxt = Array(n).fill(0);
	for (let a = 0; a < count(mine); a += 1) {
		let x = a;
		for (const v of mine) ((nxt[v] = adj[v][x % adj[v].length]), (x = Math.floor(x / adj[v].length)));
		const ok = Array(n).fill(true);
		for (let b = 0; b < count(theirs); b += 1) {
			let y = b;
			for (const v of theirs) ((nxt[v] = adj[v][y % adj[v].length]), (y = Math.floor(y / adj[v].length)));
			for (let s = 0; s < n; s += 1) {
				let v = s;
				for (let i = 0; i < n; i += 1) v = nxt[v];
				let acc = false;
				let w = v;
				do ((acc ||= chargingOf(w)), (w = nxt[w]));
				while (w !== v);
				if (!acc) ok[s] = false;
			}
		}
		ok.forEach((o, s) => o && (win[s] = 1));
	}
	return win;
}

describe('attractor (Toy Train)', () => {
	it('example: the numbers printed on the page', () => {
		const f = attractorFigures();
		expect(f.win).toEqual([1, 1, 1, 0, 0, 0, 0, 0]);
		expect(f.win).toEqual(bruteWin(EXAMPLE));
		expect(f.rounds).toBe(3);
		expect(f.firstAttr).toEqual([0, 1, 2, 3, 4, 6]);
		expect(f.outside.length).toBe(2);
		expect(f.remove.length).toBe(2);
		const steps = [...attractorSteps(EXAMPLE)];
		expect(steps[f.remove[0]].args).toMatchObject({ rest: '{5, 7}', lost: '{4, 5, 7}' });
		expect(steps[f.remove[1]].args).toMatchObject({ rest: '{3, 6}', lost: '{3, 6}' });
		expect(f.total).toBeGreaterThanOrEqual(8);
		expect(f.total).toBeLessThanOrEqual(80);
	});
	it('messages, lines and EN/VI keys', () => {
		expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.vi).sort());
		const steps = [...attractorSteps(EXAMPLE)];
		expect(missingMessages(steps, messages)).toEqual([]);
		for (const st of steps) expect(st.line).toBeGreaterThan(0);
		expect(ATTR_CODE).toContain('--cnt[u] == 0');
	});
	it('random graphs: same answer as the brute force, at most 80 steps', () => {
		const r = rng(11);
		for (let t = 0; t < 150; t += 1) {
			const g = attractorDef.random!(r);
			expect(attractorDef.check!(g)).toBeNull();
			expect(buchiWin(g)).toEqual(bruteWin(g));
			const s = collect(attractorSteps(g), 2000);
			expect(s.length).toBeLessThanOrEqual(80);
			expect(missingMessages(s, messages)).toEqual([]);
		}
	});
});
