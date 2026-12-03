import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { bruteStrings, L, parseInput, treapDemo } from './model';
import { EXAMPLE, REV_EXAMPLE, frames, resultOf, runTreap } from './figures';

describe('implicit treap visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, treapDemo, { minSteps: 8, maxSteps: 90 });
		checkErrors(expect, treapDemo, [
			{ s: 'A', pr: '1', ops: 'c 1 1' },
			{ s: 'abc', pr: '1 2 3', ops: 'c 1 1' },
			{ s: 'ABCDEFGHIJK', pr: '1 2 3 4 5 6 7 8 9 10 11', ops: 'c 1 1' },
			{ s: 'ABC', pr: '1 2', ops: 'c 1 1' },
			{ s: 'ABC', pr: '1 2 2', ops: 'c 1 1' },
			{ s: 'ABC', pr: '1 2 100', ops: 'c 1 1' },
			{ s: 'ABC', pr: '1 2 3', ops: '' },
			{ s: 'ABC', pr: '1 2 3', ops: 'c 2 1' },
			{ s: 'ABC', pr: '1 2 3', ops: 'c 1 4' },
			{ s: 'ABC', pr: '1 2 3', ops: 'x 1 2' },
			{ s: 'ABC', pr: '1 2 3', ops: 'c 1 1; c 1 1; c 1 1; c 1 1; c 1 1' },
		]);
		expect(missingMessages(runTreap(REV_EXAMPLE), treapDemo.messages)).toEqual([]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('strings agree with a brute force; the drawing keeps heap order', () => {
		const rnd = seeded(11);
		for (let round = 0; round < 500; round += 1) {
			const input = treapDemo.random(rnd);
			expect(resultOf(input).strings, JSON.stringify(input)).toEqual(bruteStrings(input));
			for (const s of runTreap(input)) {
				const pr = new Map(s.state.nodes.map((x) => [x.id, Number(String(x.sub).split(' ')[0])]));
				for (const e of s.state.edges) expect(pr.get(e.from)!).toBeGreaterThan(pr.get(e.to)!);
			}
		}
	});

	it('the worked example prints these numbers', () => {
		const st = runTreap();
		const f = frames();
		expect(f.count).toBeLessThanOrEqual(90);
		expect(st[f.built].args).toEqual({ s: 'AYBABTU', root: 'A(90)', d: 3 });
		expect(st[f.split1].args).toEqual({ la: 2, a: 'AY', lb: 5, b: 'BABTU' });
		expect(st[f.split2].args).toEqual({ la: 3, a: 'BAB', lb: 2, b: 'TU' });
		expect(st[f.merged].args).toEqual({ s: 'AYTU' });
		expect(st[f.op1].args).toEqual({ op: 'c 3 5', s: 'AYTUBAB', d: 5 });
		expect(st[f.op2].args).toEqual({ op: 'c 3 5', s: 'AYABTUB', d: 4 });
		expect(resultOf(EXAMPLE)).toEqual({ strings: ['AYTUBAB', 'AYABTUB'], maxDepth: 5 });
		expect(st[f.merge1].args).toMatchObject({ a: 'Y(77)', b: 'T(63)', win: 'Y(77)' });
		const splits = st.filter((s) => s.msg === 'splitLeft' || s.msg === 'splitRight').slice(0, 3).map((s) => [s.msg, s.args?.v, s.args?.k]);
		expect(splits).toEqual([
			['splitLeft', 'A(90)', 2],
			['splitRight', 'Y(77)', 2],
			['splitLeft', 'B(25)', 0],
		]);
		const rv = runTreap(REV_EXAMPLE);
		expect(rv[f.revTag].args).toEqual({ m: 'BCDE', v: 'B(80)', after: 'EDCB' });
		expect(rv[f.revDone].args?.s).toBe('AEDCBF');
		expect(rv[f.revPush].args).toEqual({ v: 'B(80)' });
		expect(resultOf(REV_EXAMPLE).strings).toEqual(['AEDCBF', 'DCBFAE']);
	});

	it('parse round trip', () => {
		expect(parseInput('AYBABTU', '41 77 25 90 12 63 30', 'c 3 5; c 3 5')).toEqual(EXAMPLE);
	});
});
