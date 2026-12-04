import { describe, expect, it } from 'vitest';
import { checkDemoContract } from '../kit/stepper/demo-contract';
import { seeded, stepsOf } from '../kit/stepper/demo';
import { missingMessages } from '../kit/stepper/code';
import { barnDemo, barnMessages } from './barn';
import { billboardFigure, heuristicFigure, milkFigure, overview, photoFigure, stepIndex, swapFigure } from './figures';
import {
	BARN_SAMPLE,
	BILLBOARD_SAMPLE,
	MILK_SAMPLE,
	PHOTO_SAMPLE,
	SWAP_SAMPLE,
	area,
	areaNoClamp,
	barnBest,
	barnBrute,
	barnBruteSteps,
	barnBugs,
	barnMostCowsDoor,
	barnRotate,
	barnTotal,
	barnTotals,
	billboardVisible,
	boundingBox,
	countCells,
	inside,
	intersect,
	largestN,
	lostCow,
	lostCowUnits,
	latticePoints,
	mixMilk,
	mixMilkUnits,
	pairs,
	photoBrute,
	photoCandidates,
	photoSolve,
	rect,
	swapAnswer,
	swapPeriod,
	swapPeriodByCycles,
	swapStates,
	triples,
	unionArea2,
	unionArea3,
} from './model';

describe('Circular Barn', () => {
	it('the sample: totals per door, the answer and the door', () => {
		expect(barnTotals(BARN_SAMPLE)).toEqual([57, 48, 54, 65, 66]);
		expect(barnBest(BARN_SAMPLE)).toEqual({ best: 48, door: 1 });
		expect(barnBrute(BARN_SAMPLE)).toBe(48);
		expect(BARN_SAMPLE.reduce((a, b) => a + b, 0)).toBe(29);
	});

	it('the formula equals the cow-by-cow brute force on random rings', () => {
		const rnd = seeded(7);
		for (let it = 0; it < 300; it++) {
			const n = 3 + Math.floor(rnd() * 6);
			const r = Array.from({ length: n }, () => 1 + Math.floor(rnd() * 9));
			expect(barnBest(r).best).toBe(barnBrute(r));
			expect(barnRotate(r)).toEqual(barnTotals(r));
		}
	});

	it('the numbers of From Brute Force To The Idea and How Far It Scales', () => {
		// worst case n = 1000, every room 100 cows: every door costs the same
		const big = new Array(1000).fill(100);
		expect(barnTotal(big, 0)).toBe(49_950_000);
		expect(barnTotal(big, 0)).toBeLessThan(2 ** 31 - 1);
		// the literal brute force walks the total distance for every door: about 5e10 steps
		expect(1000 * 49_950_000).toBe(49_950_000_000);
		// small edge cases of the kit
		expect(barnBest([1, 1, 1]).best).toBe(3);
		expect(barnBest([1, 1, 100])).toEqual({ best: 3, door: 2 });
		expect(barnBest(new Array(60).fill(100)).best).toBe(177_000);
		expect(barnBruteSteps(BARN_SAMPLE)).toBe(57 + 48 + 54 + 65 + 66);
	});

	it('O(n) rotation: T(s + 1) = T(s) - C + n * r[s] on the sample', () => {
		expect(57 - 29 + 5 * 4).toBe(48);
		expect(48 - 29 + 5 * 7).toBe(54);
		expect(barnRotate(BARN_SAMPLE)).toEqual([57, 48, 54, 65, 66]);
	});

	it('the counterexample and the common mistakes print what the page says', () => {
		expect(barnMostCowsDoor(BARN_SAMPLE)).toBe(2);
		expect(barnTotal(BARN_SAMPLE, 2)).toBe(54);
		expect(barnBugs.noReset(BARN_SAMPLE)).toBe(57);
		expect(barnBugs.countRooms(BARN_SAMPLE)).toBe(77);
		expect(barnBugs.counterClockwise(BARN_SAMPLE)).toBe(50);
		expect(barnBugs.bestZero(BARN_SAMPLE)).toBe(0);
		expect(barnBugs.firstOutOfRange(BARN_SAMPLE)).toEqual({ s: 1, d: 4 });
	});
});

describe('the visualizer', () => {
	it('honors the demo contract and ends on the answer', () => {
		checkDemoContract(expect, barnDemo, { minSteps: 8, maxSteps: 80 });
		const steps = stepsOf(barnDemo, BARN_SAMPLE, 'en');
		expect(steps.length).toBe(1 + 5 * 7 + 1);
		expect(steps[steps.length - 1].vars?.best).toBe(48);
		for (const lang of ['en', 'vi'] as const) expect(missingMessages(stepsOf(barnDemo, BARN_SAMPLE, lang), barnMessages)).toEqual([]);
		const rnd = seeded(3);
		for (let it = 0; it < 100; it++) {
			const r = barnDemo.random(rnd);
			const s = stepsOf(barnDemo, r, 'en');
			expect(s[s.length - 1].vars?.best).toBe(barnBest(r).best);
			expect(s.length).toBeLessThanOrEqual(80);
		}
	});

	it('the worked example steps exist and show the right totals', () => {
		const IX = stepIndex();
		const steps = stepsOf(barnDemo, BARN_SAMPLE, 'en');
		expect(IX.total).toBe(37);
		expect(steps[IX.midDoor0].vars).toMatchObject({ s: 0, d: 2, total: 23 });
		expect(steps[IX.door0].vars).toMatchObject({ s: 0, total: 57, best: 57 });
		expect(steps[IX.wrap1].vars).toMatchObject({ s: 1, d: 4, total: 48 });
		expect(steps[IX.wrap1].args).toMatchObject({ room: 0, c: 4, add: 16 });
		expect(steps[IX.door1].vars).toMatchObject({ s: 1, total: 48, best: 48 });
		expect(steps[IX.door3].vars).toMatchObject({ s: 3, total: 65, best: 48 });
		expect(steps[IX.done].vars).toMatchObject({ best: 48 });
	});
});

describe('figures', () => {
	it('overview and counterexample', () => {
		const ov = overview('en');
		expect(ov.rows.map((r) => r[5])).toEqual([57, 48, 54, 65, 66]);
		expect(ov.rows[1]).toEqual([16, 0, 8, 12, 12, 48]);
		const h = heuristicFigure('vi');
		expect(h.rows[0][5]).toBe(54);
		expect(h.rows[1][5]).toBe(48);
	});

	it('Mixing Milk: the trace of the statement, the period, the answer', () => {
		const states = mixMilk(MILK_SAMPLE.cap, MILK_SAMPLE.milk, 100);
		expect(states.slice(0, 6)).toEqual([
			[3, 4, 5],
			[0, 7, 5],
			[0, 0, 12],
			[10, 0, 2],
			[0, 10, 2],
			[0, 0, 12],
		]);
		expect(states[100]).toEqual([0, 10, 2]);
		expect(mixMilkUnits(MILK_SAMPLE.cap, MILK_SAMPLE.milk, 100)).toEqual([0, 10, 2]);
		const f = milkFigure('en');
		expect([f.tail, f.cycle]).toEqual([2, 3]);
		expect(2 + ((100 - 2) % 3)).toBe(4);
		expect(states[4]).toEqual(states[100]);
		// random buckets: amount formula == unit pouring
		const rnd = seeded(11);
		for (let it = 0; it < 200; it++) {
			const cap = [1, 2, 3].map(() => 1 + Math.floor(rnd() * 12));
			const milk = cap.map((c) => Math.floor(rnd() * (c + 1)));
			expect(mixMilk(cap, milk, 30)[30]).toEqual(mixMilkUnits(cap, milk, 30));
		}
	});

	it('Swapity Swap: period of the sample, the answer, the exhaustive bound on small n', () => {
		const { n, k, a, b } = SWAP_SAMPLE;
		expect(swapPeriod(n, a, b)).toBe(4);
		expect(swapAnswer(n, k, a, b)).toEqual([1, 2, 4, 3, 5, 7, 6]);
		expect(swapStates(n, a, b, 1)[1]).toEqual([1, 5, 7, 6, 2, 3, 4]);
		expect(swapFigure('en').period).toBe(4);
		// lcm of the cycle lengths == the simulated period; the worst pair for n = 100 (checked exhaustively in C++)
		for (let l1 = 1; l1 <= 9; l1++)
			for (let r1 = l1 + 1; r1 <= 9; r1++)
				for (let l2 = 1; l2 <= 9; l2++)
					for (let r2 = l2 + 1; r2 <= 9; r2++) expect(swapPeriod(9, [l1, r1], [l2, r2])).toBe(swapPeriodByCycles(9, [l1, r1], [l2, r2]));
		expect(swapPeriodByCycles(100, [1, 94], [2, 98])).toBe(29640);
		expect(swapPeriod(2, [1, 2], [1, 2])).toBe(1);
		expect(swapPeriod(4, [1, 2], [3, 4])).toBe(2);
		// K = 1e9 against the worst period: about 29640 rounds instead of 1e9
		expect(1e9 % 29640).toBe(1e9 - Math.floor(1e9 / 29640) * 29640);
	});

	it('Photoshoot: candidates of the sample and the trap of the range-only check', () => {
		const c = photoCandidates(PHOTO_SAMPLE.n, PHOTO_SAMPLE.b);
		expect(c[0]).toMatchObject({ a: [1, 3, 3, 4, 2], failAt: 2, reason: 'repeat' });
		expect(c[1]).toMatchObject({ a: [2, 2, 4, 3, 3], failAt: 1, reason: 'repeat' });
		expect(c[2]).toMatchObject({ a: [3, 1, 5, 2, 4], failAt: -1 });
		expect(photoSolve(5, PHOTO_SAMPLE.b)).toEqual(PHOTO_SAMPLE.answer);
		expect(photoFigure('en').candidates.length).toBe(3);
		// n = 3, b = 3 4: first value 1 gives 1 2 2, inside 1..3 but repeated
		expect(photoCandidates(3, [3, 4])[0]).toMatchObject({ a: [1, 2, 2], reason: 'repeat' });
		expect(photoSolve(3, [3, 4])).toEqual([2, 1, 3]);
		// Check Yourself 2: a "used" array shared by all candidates rejects every candidate of the sample
		const used = new Set<number>();
		let printed = false;
		for (let first = 1; first <= 5 && !printed; first++) {
			const a = [first];
			let ok = true;
			for (let i = 0; i < 5 && ok; i++) {
				if (i > 0) a.push(PHOTO_SAMPLE.b[i - 1] - a[i - 1]);
				if (a[i] < 1 || a[i] > 5 || used.has(a[i])) ok = false;
				else used.add(a[i]);
			}
			printed = ok;
		}
		expect(printed).toBe(false);
		// Where Am I?: naive pairwise substring comparison at N = 100
		let cmp = 0;
		for (let K = 1; K <= 100; K++) cmp += (((101 - K) * (100 - K)) / 2) * K;
		expect(cmp).toBe(4_249_575);
		// the solution equals the permutation brute force on random hidden permutations
		const rnd = seeded(5);
		for (let it = 0; it < 200; it++) {
			const n = 2 + Math.floor(rnd() * 6);
			const a = Array.from({ length: n }, (_, i) => i + 1);
			for (let i = n - 1; i > 0; i--) {
				const j = Math.floor(rnd() * (i + 1));
				[a[i], a[j]] = [a[j], a[i]];
			}
			const b = a.slice(0, -1).map((x, i) => x + a[i + 1]);
			expect(photoSolve(n, b)).toEqual(photoBrute(n, b));
		}
	});

	it('The Lost Cow: leg by leg equals unit by unit; the factor 9', () => {
		expect(lostCow(3, 6)).toEqual({ distance: 9, legs: 3 });
		let worst = 0;
		for (let x = 0; x <= 100; x++)
			for (let y = 0; y <= 100; y++) {
				if (x === y) continue;
				expect(lostCow(x, y).distance).toBe(lostCowUnits(x, y));
				worst = Math.max(worst, lostCow(x, y).distance / Math.abs(x - y));
			}
		expect(worst).toBeLessThanOrEqual(9);
		// the largest input: |x - y| = 1000 takes few legs
		expect(lostCow(0, 1000)).toEqual({ distance: 3046, legs: 11 });
		expect(lostCow(1000, 0)).toEqual({ distance: 5094, legs: 12 });
	});

	it('loop budgets in How Far It Scales', () => {
		// literal brute force of Circular Barn with every room 100: n doors x 50 n (n - 1) unit steps
		expect([10, 100, 1000].map((n) => n * 50 * n * (n - 1))).toEqual([45_000, 49_500_000, 49_950_000_000]);
		expect(largestN((n) => n * n)).toBe(10_000);
		expect(largestN((n) => n * n * n)).toBe(464);
		expect(largestN(triples)).toBe(844);
		expect(largestN(pairs)).toBe(14_142);
		expect(largestN((n) => n ** 4)).toBe(100);
		expect(largestN((n) => 2 ** n * n)).toBe(22);
		expect(pairs(1000)).toBe(499_500);
		expect(triples(100)).toBe(161_700);
	});
});

describe('rectangles', () => {
	it('the Blocked Billboard sample, cell by cell', () => {
		const { b1, b2, truck } = BILLBOARD_SAMPLE;
		expect(area(b1)).toBe(6);
		expect(area(b2)).toBe(16);
		expect(area(intersect(b1, truck))).toBe(1);
		expect(area(intersect(b2, truck))).toBe(4);
		expect(billboardVisible(b1, b2, truck)).toBe(17);
		expect(billboardFigure('en').visible).toEqual([5, 12]);
		expect(unionArea3(b1, b2, truck)).toBe(29);
		expect(boundingBox(b1, b2)).toEqual(rect(1, 0, 10, 5));
		// Square Pasture sample: bounding box [1, 8) x [6, 9), side 7, area 49
		const box = boundingBox(rect(6, 6, 8, 8), rect(1, 8, 4, 9));
		expect(box).toEqual(rect(1, 6, 8, 9));
		expect(Math.max(box.x2 - box.x1, box.y2 - box.y1) ** 2).toBe(49);
	});

	it('inclusion-exclusion and the bounding box against painted cells', () => {
		const rnd = seeded(9);
		const r = () => {
			const c = () => Math.floor(rnd() * 9) - 4;
			let [x1, x2, y1, y2] = [c(), c(), c(), c()];
			if (x1 > x2) [x1, x2] = [x2, x1];
			if (y1 > y2) [y1, y2] = [y2, y1];
			return rect(x1, y1, x2, y2);
		};
		const box = rect(-5, -5, 5, 5);
		for (let it = 0; it < 500; it++) {
			const [a, b, c] = [r(), r(), r()];
			expect(unionArea2(a, b)).toBe(countCells(box, (x, y) => inside(a, x, y) || inside(b, x, y)));
			expect(unionArea3(a, b, c)).toBe(countCells(box, (x, y) => inside(a, x, y) || inside(b, x, y) || inside(c, x, y)));
		}
	});

	it('the pitfalls: no clamp, closed convention', () => {
		// edge case 2 of the kit: the truck left of the billboards (x-overlap negative, y-overlap positive)
		const miss = intersect(rect(0, 0, 3, 3), rect(-6, 1, -2, 2));
		expect(areaNoClamp(miss)).toBe(-2);
		expect(9 + 9 - areaNoClamp(miss) - areaNoClamp(intersect(rect(5, 0, 8, 3), rect(-6, 1, -2, 2)))).toBe(27);
		// edge case 3: diagonal miss, both overlaps negative, the product is positive
		const diag = intersect(rect(0, 0, 3, 3), rect(-4, -4, -1, -1));
		expect([diag.x2 - diag.x1, diag.y2 - diag.y1]).toEqual([-1, -1]);
		expect(areaNoClamp(diag)).toBe(1);
		// closed convention on the sample: (2 + 1) * (3 + 1) = 12 lattice points for billboard 1, not 6 cells
		expect(latticePoints(BILLBOARD_SAMPLE.b1)).toBe(12);
		// two rectangles that share an edge: half-open area 0, closed counting finds a shared column of points
		expect(area(intersect(rect(0, 0, 2, 2), rect(2, 0, 4, 2)))).toBe(0);
		expect(latticePoints(intersect(rect(0, 0, 2, 2), rect(2, 0, 4, 2)))).toBe(3);
	});
});
