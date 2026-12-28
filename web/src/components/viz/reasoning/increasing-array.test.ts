import { describe, expect, it } from 'vitest';
import solution from '../../../../../solutions/foundations/reasoning/increasingarray.cpp?raw';
import { missingMessages } from '../kit/stepper/code';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { stepsOf } from '../kit/stepper/demo';
import { randInt, seeded } from '../kit/stepper/rng';
import { bruteIncreasesOnly, EXAMPLE_X, EXERCISE_X } from './reasoning';
import { SCAN_CODE, scanDemo } from './increasing-array';

const codeLines = SCAN_CODE.split('\n');
const inputs = [EXERCISE_X, EXAMPLE_X, [7], [3, 1, 1], [5, 4, 3, 2, 1], [2, 2, 2], [999, 1, 999]];
const rnd = seeded(1094);
for (let k = 0; k < 200; k++) inputs.push(Array.from({ length: randInt(rnd, 1, 7) }, () => randInt(rnd, 1, 6)));

describe('Increasing Array scan', () => {
	it('demo contract: captions in both languages, round trip, share link', () => {
		checkDemoContract(expect, scanDemo, { minSteps: 20, maxSteps: 20 });
		checkErrors(expect, scanDemo, [{ x: '' }, { x: '1 a' }, { x: '1.5' }, { x: '0 1' }, { x: '1000' }, { x: '1 '.repeat(13) }]);
	});

	it('final need and moves equal a brute force, on every input', () => {
		const used = new Set<string>();
		for (const x of inputs) {
			const steps = stepsOf(scanDemo, x, 'en');
			expect(steps.length).toBe(3 * x.length + 2);
			expect(missingMessages(steps, scanDemo.messages)).toEqual([]);
			for (const s of steps) used.add(s.msg);
			const last = steps[steps.length - 1];
			expect(last.vars).toEqual({ need: Math.max(...x), moves: bruteIncreasesOnly(x) });
			const repaired = last.state.rows[1].values as number[];
			expect(repaired).toEqual(x.map((_, i) => Math.max(...x.slice(0, i + 1))));
			expect(repaired.reduce((s, v, i) => s + v - x[i], 0)).toBe(last.vars!.moves);
		}
		expect([...used].sort()).toEqual(Object.keys(scanDemo.messages.en).sort());
	});

	it('the invariant holds after every position', () => {
		for (const x of inputs) {
			const steps = stepsOf(scanDemo, x, 'vi');
			x.forEach((_, k) => {
				const prefix = x.slice(0, k + 1);
				const { need, moves } = steps[3 * (k + 1)].vars!;
				expect([need, moves]).toEqual([Math.max(...prefix), bruteIncreasesOnly(prefix)]);
			});
		}
	});

	it('the code panel is a piece of the solution and each step highlights its own line', () => {
		expect(codeLines.length).toBeLessThan(solution.split('\n').length);
		for (const l of codeLines) expect(solution).toContain(l);
		const needle: Record<string, string> = {
			start: 'long long moves = 0;',
			readFirst: 'cin >> x;',
			read: 'cin >> x;',
			first: 'if (i == 0) need = x;',
			hold: 'need = max(need, x);',
			equal: 'need = max(need, x);',
			up: 'need = max(need, x);',
			pay: 'moves += need - x;',
			free: 'moves += need - x;',
			done: 'cout << moves',
		};
		for (const x of inputs) for (const s of stepsOf(scanDemo, x, 'en')) expect(codeLines[s.line! - 1]).toContain(needle[s.msg]);
	});

	it('the start frame gives no answer of the exercise away', () => {
		const start = stepsOf(scanDemo, scanDemo.example, 'en')[0];
		expect(scanDemo.example).toEqual([4, 1, 3, 2, 6, 5]);
		expect(start.vars).toEqual({ need: 0, moves: 0 });
		expect(start.state.rows[1].values.every((v) => v === '·')).toBe(true);
		expect(start.state.rows[1].subs!.every((v) => v === undefined)).toBe(true);
	});
});
