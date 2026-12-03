import { describe, expect, it } from 'vitest';
import { seeded } from '../kit/stepper/demo';
import { collect } from '../kit/types';
import { bruteAnswers, DEQUE_CODE, dequeDemo, dequeMessages, dequeRun, EXAMPLE as DQ, parseDeque, randomDeque } from './deque';
import { dequeIndex, dequeSteps, envelopePolyline, lichaoIndex, lichaoSteps, overviewScene } from './figures';
import { envelope, EXAMPLE as LC, lichaoDemo, lichaoMessages, lichaoRun, parseLiChao } from './lichao';

const answersOf = (S: ReturnType<typeof dequeSteps>) => S.filter((s) => s.msg === 'answer' || s.msg === 'answerOne').map((s) => s.vars!.ans);

describe('deque hull demo', () => {
	it('answers the example like the brute force (1 4 3 5 -1) with two back pops and two front pops', () => {
		const S = dequeSteps();
		expect(answersOf(S)).toEqual([1, 4, 3, 5, -1]);
		expect(bruteAnswers(DQ)).toEqual([1, 4, 3, 5, -1]);
		expect(S.filter((s) => s.msg === 'popBack').length).toBe(2);
		expect(S.filter((s) => s.msg === 'popFront').length).toBe(2);
	});
	it('matches the brute force on random monotone inputs, every line popped at most once', () => {
		const rnd = seeded(7);
		for (let k = 0; k < 400; k++) {
			const inp = randomDeque(rnd);
			const S = collect(dequeRun(inp, 'en'));
			expect(answersOf(S)).toEqual(bruteAnswers(inp));
			const pops = S.filter((s) => ['popBack', 'popFront', 'sameDrop', 'sameKeep'].includes(s.msg)).length;
			expect(pops).toBeLessThanOrEqual(inp.lines.length);
		}
	});
	it('handles equal slopes both ways', () => {
		const S = collect(dequeRun({ lines: [[1, 3], [1, 5], [1, 0]], xs: [0, 1, 2] }, 'en'));
		expect(S.map((s) => s.msg)).toContain('sameKeep');
		expect(S.map((s) => s.msg)).toContain('sameDrop');
		expect(answersOf(S)).toEqual([3, 4, 2]);
	});
	it('parses and rejects inputs', () => {
		expect(parseDeque(dequeDemo.format(DQ))).toEqual({ ok: true, value: DQ });
		expect(parseDeque({ lines: '1 2, 2 3', xs: '0 1' })).toEqual({ ok: false, error: 'slopes' });
		expect(parseDeque({ lines: '2 2, 1 3', xs: '3 1' })).toEqual({ ok: false, error: 'xs' });
		expect(parseDeque({ lines: '2 2, 1', xs: '3 1' })).toEqual({ ok: false, error: 'odd' });
		expect(parseDeque({ lines: '2 2', xs: '3 4' })).toEqual({ ok: false, error: 'count' });
		expect(parseDeque({ lines: '9 2', xs: '3' })).toEqual({ ok: false, error: 'range' });
	});
	it('has matching message keys and valid code lines', () => {
		expect(Object.keys(dequeMessages.vi).sort()).toEqual(Object.keys(dequeMessages.en).sort());
		const n = DEQUE_CODE.split('\n').length;
		for (const s of dequeSteps()) {
			expect(dequeMessages.en[s.msg]).toBeDefined();
			expect(s.line).toBeGreaterThan(0);
			expect(s.line).toBeLessThanOrEqual(n);
		}
	});
	it('figure indices point at the intended steps', () => {
		const S = dequeSteps();
		const I = dequeIndex(S);
		expect(S[I.popBack].args).toMatchObject({ a: 'L1', b: 'L2', c: 'L3', lhs: 2, rhs: 6 });
		expect(S[I.popFront].args).toMatchObject({ f: 'L1', g: 'L3', vf: 7, vg: 3 });
		expect(S[I.answer].vars).toMatchObject({ x: 5, ans: 5 });
		expect(S[I.last].vars).toMatchObject({ x: 6, ans: -1 });
	});
	it('overview envelope has the hull corners of the example', () => {
		const env = envelopePolyline(DQ.lines, -1, 8);
		// L1 until x = 1 (meets L3), L3 until x = 2.5 (meets L5), then L5
		expect(env.map((p) => [p[0], p[1]])).toEqual([
			[-1, -5],
			[1, 1],
			[2.5, 2.5],
			[8, -3],
		]);
		expect(overviewScene().segments!.length).toBe(5);
	});
});

describe('Li Chao demo', () => {
	it('stores the lines as on the page and answers every x like the brute force', () => {
		const S = lichaoSteps();
		const stored = S[S.length - 1].state.result!.stored as Record<number, [number, number]>;
		expect(stored).toEqual({ 1: [1, 0], 2: [2, -3], 3: [-2, 14], 6: [-1, 9], 7: [0, 5] });
		expect(envelope(LC.lines)).toEqual([-1, 1, 3, 4, 4, 2, 0, -2]);
		const I = lichaoIndex(S);
		expect(S[I.query].args).toMatchObject({ best: 2, truth: 2 });
		expect(S[I.rootSwap].vars).toMatchObject({ l: 1, r: 8, mid: 4 });
		expect(S[I.goLeft].vars).toMatchObject({ l: 5, r: 8, mid: 6 });
		expect(S[I.built + 1].msg).toBe('qEval');
	});
	it('every query equals the true minimum on random inputs', () => {
		const rnd = seeded(11);
		for (let k = 0; k < 300; k++) {
			const inp = lichaoDemo.random(rnd);
			inp.xs = [1, 2, 3, 4, 5, 6, 7, 8];
			const S = collect(lichaoRun(inp, 'en'));
			const got = S.filter((s) => s.msg === 'qDone').map((s) => s.args!.best);
			expect(got).toEqual(envelope(inp.lines));
		}
	});
	it('parses, has matching messages and valid lines', () => {
		expect(parseLiChao(lichaoDemo.format(LC))).toEqual({ ok: true, value: LC });
		expect(parseLiChao({ lines: '1 2', xs: '9' })).toEqual({ ok: false, error: 'range' });
		expect(Object.keys(lichaoMessages.vi).sort()).toEqual(Object.keys(lichaoMessages.en).sort());
		const n = lichaoDemo.code.split('\n').length;
		for (const s of lichaoSteps('vi')) {
			expect(lichaoMessages.vi[s.msg]).toBeDefined();
			expect(s.line).toBeGreaterThan(0);
			expect(s.line).toBeLessThanOrEqual(n);
		}
	});
});
