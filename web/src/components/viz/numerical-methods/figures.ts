/**
 * Figures and printed numbers of the Numerical Methods page (EN and VI import the same functions).
 * numerical-methods.test.ts asserts every number the page prints.
 */
import type { Lang, Messages, Step } from '../kit/types';
import type { EngineDemo } from '../kit/stepper/demo';
import type { GeoFrame, GPoint, GSegment, Pt } from '../engines/geometry/types';
import { NEWTON_EXAMPLE, newtonDemo, newtonTrace, simpsonDemo, simpsonTrace, type NewtonInput } from './numerical';

export { newtonDemo, simpsonDemo };

/** Inputs of the step figures and the counterexample. */
export const SIMPSON_WORKED = { fn: 'sqrt', k: 3 } as const;
export const SIMPSON_FOOLED = { fn: 'sqrt', k: 2 } as const;
export const SIMPSON_FOOLED_PEAK = { fn: 'peak', k: 3 } as const;

const ovText = {
	en: { curve: 'y = x² − 2', tangent: 'tangent lines: each zero is the next x', iter: 'iterates x₀, x₁, x₂, …', title: 'Newton on x² − 2 from x₀ = 1' },
	vi: { curve: 'y = x² − 2', tangent: 'các tiếp tuyến: nghiệm của mỗi tiếp tuyến là x tiếp theo', iter: 'các điểm lặp x₀, x₁, x₂, …', title: 'Newton trên x² − 2 từ x₀ = 1' },
} satisfies Record<Lang, Record<string, string>>;

const SUBS = '₀₁₂₃₄₅₆₇₈₉';

function* newtonOverviewRun(q: NewtonInput, lang: Lang): Generator<Step<GeoFrame>> {
	const t = ovText[lang];
	const f = (x: number) => x * x - q.c;
	const ev = newtonTrace(q).filter((e) => e.kind !== 'done');
	const pts: GPoint[] = [];
	const segs: GSegment[] = [];
	ev.slice(0, 3).forEach((e, k) => {
		pts.push({ at: [e.x, e.fx], label: `x${SUBS[k]}`, mark: 'active', dir: k === 0 ? 'se' : 'nw' });
		segs.push({ a: [e.x, e.fx], b: [e.next, 0], mark: 'candidate' });
		segs.push({ a: [e.next, 0], b: [e.next, f(e.next)], dashed: true });
	});
	const curve: Pt[] = Array.from({ length: 41 }, (_, i) => {
		const x = 0.6 + (1.2 * i) / 40;
		return [x, f(x)] as Pt;
	});
	yield {
		state: {
			scene: { title: t.title, polygons: [{ pts: curve, open: true, mark: 'visited' }], points: [...pts, { at: [Math.sqrt(q.c), 0], label: '√2', mark: 'done', dir: 's' }], segments: segs, view: { x: [0.5, 1.9], y: [-1.3, 1.4] } },
			stats: ev.slice(0, 4).map((e, k) => ({ label: `x${SUBS[k + 1]}`, value: String(Number(e.next.toFixed(9))) })),
			legend: [
				{ mark: 'visited', label: t.curve },
				{ mark: 'candidate', label: t.tangent },
				{ mark: 'active', label: t.iter },
			],
		},
		line: 1,
		msg: 'overview',
		vars: {},
		args: {},
	};
}

const staticMessages: Messages = {
	en: { overview: 'Each tangent line meets the axis at the next iterate; the correct digits double each time.' },
	vi: { overview: 'Mỗi tiếp tuyến cắt trục tại điểm lặp tiếp theo; số chữ số đúng tăng gấp đôi mỗi lần.' },
};

export const newtonOverviewDemo: EngineDemo<NewtonInput, GeoFrame> = {
	...newtonDemo,
	id: 'newton-overview',
	code: 'x = x - f(x) / f\'(x)',
	messages: staticMessages,
	example: NEWTON_EXAMPLE,
	random: () => NEWTON_EXAMPLE,
	run: newtonOverviewRun,
};

/** Step indices of the worked examples, searched in the runs (never typed by hand). */
export function workedSteps() {
	const nsteps = [...newtonDemo.run(NEWTON_EXAMPLE, 'en')];
	const ssteps = [...simpsonDemo.run(SIMPSON_WORKED, 'en')];
	const firstAccept = ssteps.findIndex((s) => s.msg === 'accept');
	const lastAccept = ssteps.map((s) => s.msg).lastIndexOf('accept');
	return { newton: [1, 2, 3], newtonTotal: nsteps.length, simpsonSplit: 0, simpsonFirstAccept: firstAccept, simpsonLastAccept: lastAccept, simpsonTotal: ssteps.length };
}

/** Numbers printed on the page. */
export function pageNumbers() {
	const nt = newtonTrace(NEWTON_EXAMPLE);
	const fb = newtonTrace({ c: 2, hi: 1.5 });
	const sw = simpsonTrace(SIMPSON_WORKED);
	const sf = simpsonTrace(SIMPSON_FOOLED);
	const sp = simpsonTrace(SIMPSON_FOOLED_PEAK);
	const s4 = simpsonTrace({ fn: 'sqrt', k: 4 });
	return {
		newtonIterates: nt.flatMap((e) => (e.kind === 'done' ? [] : [e.next])),
		newtonIters: nt.at(-1)!.kind === 'done' ? (nt.at(-1) as { iters: number }).iters : -1,
		fallbackFirst: fb[0],
		fallbackIters: (fb.at(-1) as { iters: number }).iters,
		worked: { calls: sw.calls.length, pieces: sw.calls.filter((c) => c.accepted).map((c) => [c.a, c.b]), total: sw.total, evals: sw.evals },
		fooled: { calls: sf.calls.length, total: sf.total, delta: sf.calls[0].delta, evals: sf.evals },
		fooledPeak: { calls: sp.calls.length, total: sp.total, exact: sp.exact },
		k4: { evals: s4.evals, total: s4.total },
	};
}
