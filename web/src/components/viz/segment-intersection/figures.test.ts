import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { captionOf, stepsOf } from '../kit/stepper/demo';
import { bruteIntersect } from '../engines/geometry/demos/segment-intersection';
import { boxTrapDemo, COLLINEAR_GAP, figureSteps, orientations, sampleTest, segPageDemo, stepsFor } from './figures';

const verdict = (p: Parameters<typeof stepsFor>[0]) => stepsFor(p).at(-1)!.vars!.result;

describe('segment intersection page figures', () => {
	it('player contract', () => checkDemoContract(expect, segPageDemo));

	it('the CSES sample answers NO YES YES YES YES', () => {
		expect([1, 2, 3, 4, 5].map((k) => verdict(sampleTest(k)))).toEqual(['false', 'true', 'true', 'true', 'true']);
		for (let k = 1; k <= 5; k++) {
			const [a, b, c, d] = sampleTest(k);
			expect(bruteIntersect(a, b, c, d)).toBe(k !== 1);
		}
	});

	it('orientation values printed on the page', () => {
		expect(orientations(sampleTest(1))).toEqual([4, 2, -3, -1]);
		expect(orientations(sampleTest(2))).toEqual([0, 2, 0, -2]);
		expect(orientations(sampleTest(3))).toEqual([6, -6, -6, 6]);
		expect(orientations(sampleTest(4))).toEqual([10, -6, -9, 7]);
		expect(orientations(sampleTest(5))).toEqual([0, 0, 0, 0]);
		expect(orientations(COLLINEAR_GAP)).toEqual([0, 0, 0, 0]);
	});

	it('figure steps say what the page says', () => {
		const F = figureSteps();
		const at = (f: { input: Parameters<typeof stepsFor>[0]; step: number }) => stepsFor(f.input)[f.step];
		for (const f of Object.values(F)) expect(f.step).toBeGreaterThanOrEqual(0);
		// overview: test 4 crosses at (13/4, 17/8), printed as about (3.25, 2.13); signs +1 -1 -1 +1
		const ov = at(F.overview);
		expect(ov.msg).toBe('yes');
		expect(ov.args).toMatchObject({ x: 3.25, y: 2.13 });
		expect(ov.state.stats!.map((s) => s.value)).toEqual(['+1', '−1', '−1', '+1']);
		expect(stepsFor(sampleTest(4)).length).toBe(6);
		expect(at(F.sameSide).msg).toBe('no.ab');
		expect(at(F.test4abd).args).toMatchObject({ key: 'ab_d', cr: -6 });
		expect(at(F.test4cda).args).toMatchObject({ key: 'cd_a', cr: -9 });
		expect(at(F.touch)).toMatchObject({ msg: 'on.yes', args: { key: 'ab_c', r: 'c' } });
		expect(at(F.overlap)).toMatchObject({ msg: 'on.yes', args: { key: 'ab_c', r: 'c' } });
		expect(at(F.gap).msg).toBe('no.col');
		// the collinear gap visits all four on_segment checks before the verdict
		expect(stepsFor(COLLINEAR_GAP).filter((s) => s.msg === 'on.no').length).toBe(4);
		// test 5 stops at the first on_segment check: 6 steps (init, 4 orientations, on.yes) + the answer
		expect(stepsFor(sampleTest(5)).length).toBe(7);
	});

	it('guided exercise answers', () => {
		// 1. test 3 crosses at the lattice point (3, 2)
		expect(stepsFor(sampleTest(3)).at(-1)!.args).toMatchObject({ x: 3, y: 2 });
		// 4. T-touch: (3, 2)-(3, 5) starts on ab
		expect(stepsFor([sampleTest(1)[0], sampleTest(1)[1], [3, 2], [3, 5]]).at(-1)!.vars!.result).toBe('true');
		// 5. parallel (1, 2)-(5, 4): both orientations +4, NO
		expect(orientations([[1, 1], [5, 3], [1, 2], [5, 4]]).slice(0, 2)).toEqual([4, 4]);
		expect(verdict([[1, 1], [5, 3], [1, 2], [5, 4]])).toBe('false');
	});

	it('box-trap figure: cross = 2 and both captions filled', () => {
		const st = stepsOf(boxTrapDemo, boxTrapDemo.example, 'en');
		expect(st.length).toBe(2);
		expect(st[1].vars!.cr).toBe(2);
		for (const lang of ['en', 'vi'] as const)
			for (const s of stepsOf(boxTrapDemo, boxTrapDemo.example, lang)) expect(captionOf(boxTrapDemo.messages, s, lang)).not.toMatch(/\{\w+\}/);
	});
});
