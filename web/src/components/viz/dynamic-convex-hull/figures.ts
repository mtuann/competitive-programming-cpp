/**
 * Figures and printed numbers of the Dynamic Convex Hull page (EN and VI import the same functions).
 * Step indices are searched in the demos' runs, never typed by hand; figures.test.ts asserts every number.
 */
import type { Lang, Messages, Step } from '../kit/types';
import { collect } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, GSegment, Pt } from '../engines/geometry/types';
import { addLower, addUpper, insertDemo, SAMPLE, staticUpper, type HullInput } from './insert-hull';
import { bridgeDemo } from './bridge';

export { insertDemo, bridgeDemo, SAMPLE };

/** Step indices of the worked example. */
export function workedSteps() {
	const s = collect(insertDemo.run(SAMPLE, 'en'));
	const find = (msg: string, args: Record<string, unknown>) => s.findIndex((x) => x.msg === msg && Object.entries(args).every(([k, v]) => x.args?.[k] === v));
	return {
		triangle: find('low.add', { p: 3 }),
		six: find('low.same', { p: 6 }),
		covered: find('covered', { p: 7 }),
		insert8: find('put', { p: 8 }),
		pop6: find('pop', { b: '6' }),
		flat4: find('pop.flat', { b: '4' }),
		end9: find('pop', { b: '1' }),
		query: s.length - 1,
		total: s.length,
	};
}

/** The chains after the first k points, and how many corners the upper chain erased so far. */
export function chainsAfter(k: number) {
	let up: Pt[] = [];
	let down: Pt[] = [];
	let erased = 0;
	for (const p of SAMPLE.pts.slice(0, k)) {
		const u = addUpper(up, p);
		up = u.h;
		erased += u.erased.length;
		down = addLower(down, p).h;
	}
	const id = (h: Pt[]) => h.map((p) => SAMPLE.pts.findIndex((q) => q[0] === p[0] && q[1] === p[1]) + 1);
	return { up, down, upIds: id(up), downIds: id(down), erased };
}

/** Steps of the bridge example. */
export function bridgeSteps() {
	const s = collect(bridgeDemo.run(bridgeDemo.example, 'en'));
	return { start: 0, case5: s.findIndex((x) => x.msg === 'c5'), last: s.length - 1, cases: s.map((x) => x.msg).filter((m) => m[0] === 'c') };
}

// ---- counterexample: the chain alone cannot undo an insertion ----------------------------------------------------

const cxText = {
	en: { wrong: 'joining the neighbors of 8', right: 'true upper chain without 8', lost: 'the erased corners that must come back' },
	vi: { wrong: 'nối hai láng giềng của 8', right: 'dây trên đúng khi không có 8', lost: 'các đỉnh đã xóa cần quay lại' },
} satisfies Record<Lang, Record<string, string>>;

/** Upper chain of the worked example after deleting point 8: [what the chain can offer, the truth]. */
export function deletion() {
	const gone = SAMPLE.pts[7];
	const joined = chainsAfter(9).up.filter((p) => p !== gone);
	return { joined, truth: staticUpper(SAMPLE.pts.filter((p) => p !== gone)) };
}

function* counterRun(_: HullInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = cxText[lang];
	const { joined, truth } = deletion();
	const chain = (h: Pt[], mark: GSegment['mark'], dashed = false): GSegment[] => h.slice(1).map((b, i) => ({ a: h[i], b, mark, dashed }));
	const inTruth = (p: Pt) => truth.some((c) => c === p);
	yield {
		state: {
			scene: {
				segments: [...chain(joined, 'bad', true), ...chain(truth, 'done')],
				points: SAMPLE.pts.map((at, i) => ({ at, label: `${i + 1}`, mark: i === 7 ? 'bad' : inTruth(at) ? (joined.includes(at) ? 'done' : 'active') : 'muted' })),
			},
			legend: [
				{ mark: 'bad', label: t.wrong },
				{ mark: 'done', label: t.right },
				{ mark: 'active', label: t.lost },
			],
		},
		line: 1,
		msg: 'counter',
		vars: {},
		args: {},
	};
}

const counterMessages: Messages = {
	en: { counter: 'Delete point 8 from the final upper chain 9, 8, 2. Joining its neighbors gives the edge 9–2, but points 4, 5 and 6 are above it: the right chain is 9, 5, 6, 2, and the map no longer has 5 and 6.' },
	vi: { counter: 'Xóa điểm 8 khỏi dây trên cuối cùng 9, 8, 2. Nối hai láng giềng của nó cho cạnh 9–2, nhưng các điểm 4, 5 và 6 nằm cao hơn cạnh này: dây đúng là 9, 5, 6, 2, mà map không còn 5 và 6.' },
};

/** One static frame (used only with GeometryFrame). */
export const counterDemo: EngineDemo<HullInput, GeoFrame> = { ...insertDemo, id: 'dyn-hull-counter', code: '// delete point 8', messages: counterMessages, random: () => SAMPLE, run: counterRun };

// ---- numbers of How Far It Scales ---------------------------------------------------------------------------------

export function bounds() {
	const cross = (C: bigint) => 4n * C * C;
	return {
		cf: cross(10n ** 6n),
		template: cross(10n ** 9n),
		heights: 12n * 10n ** 27n, // (C * 2C + 2C * 2C) * 2C at C = 10^9
		llmax: 2n ** 63n - 1n,
		i128max: 2n ** 127n - 1n,
		rebuild: (q: number) => (q * q) / 4, // q / 2 insertions, q / 4 points on average, two passes
		chains: (q: number) => 2 * q * Math.log2(q),
	};
}
