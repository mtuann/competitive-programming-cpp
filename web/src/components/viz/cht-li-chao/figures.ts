/**
 * Static figures of the CHT / Li Chao page (EN and VI import the same functions); cht.test.ts asserts them.
 * Step figures are steps of dequeRun / lichaoRun on the examples, picked by message; the overview is a plain
 * Plane scene: the example lines and their lower envelope.
 */
import type { Lang, Step } from '../kit/types';
import { collect } from '../kit/types';
import { clipLine, type GeoFrame, type GSegment, type Pt, type Scene } from '../engines/geometry/types';
import type { StFrame } from '../engines/segment-tree/types';
import { dequeRun, EXAMPLE as DQ } from './deque';
import { lichaoRun, EXAMPLE as LC } from './lichao';

export const dequeSteps = (lang: Lang = 'en'): Step<GeoFrame>[] => collect(dequeRun(DQ, lang));
export const lichaoSteps = (lang: Lang = 'en'): Step<StFrame>[] => collect(lichaoRun(LC, lang));

export function dequeIndex(S = dequeSteps()) {
	const at = (msg: string, k = 0) => S.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return { popBack: at('popBack'), popFront: at('popFront'), answer: at('answer', 1), last: S.length - 2 };
}

export function lichaoIndex(S = lichaoSteps()) {
	const at = (msg: string, k = 0) => S.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
	return { rootSwap: at('cmpSwap'), goLeft: at('goLeft'), query: at('qDone', 1), built: at('qEval') - 1 };
}

/** Lower envelope of lines over [x0, x1] as polyline vertices (exact breakpoints, floats only for drawing). */
export function envelopePolyline(lines: [number, number][], x0: number, x1: number): Pt[] {
	const ev = (x: number) => Math.min(...lines.map(([m, b]) => m * x + b));
	const xs = new Set<number>([x0, x1]);
	for (const [m1, b1] of lines)
		for (const [m2, b2] of lines)
			if (m1 !== m2) {
				const x = (b2 - b1) / (m1 - m2);
				if (x > x0 && x < x1) xs.add(x);
			}
	const pts = [...xs].sort((a, b) => a - b).map((x) => [x, ev(x)] as Pt);
	// keep only the corners
	return pts.filter((p, i) => i === 0 || i === pts.length - 1 || Math.abs((pts[i + 1][1] - p[1]) * (p[0] - pts[i - 1][0]) - (p[1] - pts[i - 1][1]) * (pts[i + 1][0] - p[0])) > 1e-9);
}

/** Overview: the five example lines of the deque demo and their lower envelope (the min the DP asks for). */
export const OVERVIEW_VIEW = { x: [-1, 8] as [number, number], y: [-6, 9] as [number, number] };
export function overviewScene(): Scene {
	const segments: GSegment[] = [];
	DQ.lines.forEach(([m, b], i) => {
		const c = clipLine([0, b], [1, m], OVERVIEW_VIEW);
		if (c) segments.push({ a: [c[0], b + m * c[0]], b: [c[1], b + m * c[1]], mark: 'muted', label: `L${i + 1}` });
	});
	return { segments, polygons: [{ pts: envelopePolyline(DQ.lines, OVERVIEW_VIEW.x[0], OVERVIEW_VIEW.x[1]), open: true, mark: 'done' }], view: OVERVIEW_VIEW };
}

export const overviewLegend = (lang: Lang) =>
	lang === 'en'
		? [
				{ mark: 'muted' as const, label: 'the lines y = m·x + b' },
				{ mark: 'done' as const, label: 'lower envelope: min over the lines' },
			]
		: [
				{ mark: 'muted' as const, label: 'các đường y = m·x + b' },
				{ mark: 'done' as const, label: 'bao dưới: min trên các đường' },
			];
