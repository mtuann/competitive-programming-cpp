/**
 * Static figures of the Heaps And Ordered Sets page (EN and VI): the Traffic Lights model (set of positions +
 * multiset of gaps), its overview and per-light figures, the lazy-deletion heap on the same input, and the
 * indices of the heap / BST steps shown on the page. Every printed number is asserted in heaps.test.ts.
 */
import type { Mark } from '../kit/marks';
import { collect, type Lang } from '../kit/types';
import { bstDemo, heapDemo } from './tree-ops';

export const TL_EXAMPLE = { x: 8, lights: [3, 6, 2] };

export interface TlStep {
	p: number;
	a: number;
	b: number;
	erased: number;
	added: [number, number];
	positions: number[];
	gapsBefore: number[];
	gapsAfter: number[];
	answer: number;
}

/** The solution's loop on (x, lights), with the sorted containers after each light. */
export function trafficLights(x: number, lights: number[]): TlStep[] {
	const pos = [0, x];
	let gaps = [x];
	const out: TlStep[] = [];
	for (const p of lights) {
		const j = pos.findIndex((v) => v > p); // upper_bound
		const a = pos[j - 1];
		const b = pos[j];
		const before = [...gaps];
		const k = gaps.indexOf(b - a); // erase ONE copy
		gaps = [...gaps.slice(0, k), ...gaps.slice(k + 1), p - a, b - p].sort((u, v) => u - v);
		pos.splice(j, 0, p);
		out.push({ p, a, b, erased: b - a, added: [p - a, b - p], positions: [...pos], gapsBefore: before, gapsAfter: [...gaps], answer: gaps[gaps.length - 1] });
	}
	return out;
}

/** Brute force: longest gap after sorting all positions. */
export function trafficBrute(x: number, lights: number[]): number[] {
	const out: number[] = [];
	const pos = [0, x];
	for (const p of lights) {
		pos.push(p);
		const s = [...pos].sort((u, v) => u - v);
		out.push(Math.max(...s.slice(1).map((v, i) => v - s[i])));
	}
	return out;
}

/** The same answers from a max-heap with lazy deletion (two heaps, simulated with sorted arrays). */
export function trafficLazyHeap(x: number, lights: number[]) {
	const inHeap = [x];
	const deleted: number[] = [];
	const pos = [0, x];
	const answers: number[] = [];
	const desc = (arr: number[]) => arr.sort((u, v) => v - u);
	for (const p of lights) {
		const j = pos.findIndex((v) => v > p);
		const a = pos[j - 1];
		const b = pos[j];
		pos.splice(j, 0, p);
		deleted.push(b - a);
		inHeap.push(p - a, b - p);
		desc(inHeap);
		desc(deleted);
		while (deleted.length && inHeap[0] === deleted[0]) {
			inHeap.shift();
			deleted.shift();
		}
		answers.push(inHeap[0]);
	}
	return { answers, inHeapSize: inHeap.length, deletedSize: deleted.length };
}

const T = {
	en: { lights: 'set lights (sorted positions)', before: 'multiset gaps before', after: 'multiset gaps after', street: 'the street after all lights (0 and x are the ends)', p: 'p', a: 'prev', b: 'upper_bound', new: 'new light', nb: 'neighbours a, b', erased: 'erased: ONE copy of b − a', added: 'inserted: p − a and b − p', max: 'answer: the largest gap (*rbegin())' },
	vi: { lights: 'set lights (vị trí đã sắp xếp)', before: 'multiset gaps trước', after: 'multiset gaps sau', street: 'con đường sau mọi đèn (0 và x là hai đầu)', p: 'p', a: 'prev', b: 'upper_bound', new: 'đèn mới', nb: 'hai hàng xóm a, b', erased: 'bị xóa: MỘT bản của b − a', added: 'được thêm: p − a và b − p', max: 'đáp án: khoảng lớn nhất (*rbegin())' },
} as const;

/** F1: the sample street after all lights, gaps as brackets, the longest one marked. */
export function overview(lang: Lang) {
	const steps = trafficLights(TL_EXAMPLE.x, TL_EXAMPLE.lights);
	const pos = steps[steps.length - 1].positions;
	const best = steps[steps.length - 1].answer;
	const brackets = pos.slice(1).map((v, i) => ({ from: i, to: i + 1, label: String(v - pos[i]), mark: (v - pos[i] === best ? 'done' : undefined) as Mark | undefined }));
	return { strip: { values: pos, brackets, title: T[lang].street, indexBase: null }, best };
}

/** One figure per light: the set with the neighbours, the multiset before (erased copy) and after (new gaps, max). */
export function lightFigure(lang: Lang, k: number) {
	const s = trafficLights(TL_EXAMPLE.x, TL_EXAMPLE.lights)[k];
	const t = T[lang];
	const pi = s.positions.indexOf(s.p);
	const before: Record<number, Mark | undefined> = { [s.gapsBefore.indexOf(s.erased)]: 'bad' };
	const after: Record<number, Mark | undefined> = {};
	const used = new Set<number>();
	for (const g of s.added) {
		const i = s.gapsAfter.findIndex((v, idx) => v === g && !used.has(idx));
		used.add(i);
		after[i] = 'active';
	}
	after[s.gapsAfter.length - 1] = 'done';
	return {
		step: s,
		lights: {
			values: s.positions,
			marks: { [pi]: 'active', [pi - 1]: 'visited', [pi + 1]: 'visited' } as Record<number, Mark | undefined>,
			pointers: [
				{ at: pi - 1, label: t.a },
				{ at: pi, label: t.p, mark: 'active' as Mark },
				{ at: pi + 1, label: t.b },
			],
			title: t.lights,
			indexBase: null,
		},
		before: { values: s.gapsBefore, marks: before, title: t.before, indexBase: null },
		after: { values: s.gapsAfter, marks: after, title: t.after, indexBase: null },
		legend: [
			{ mark: 'active' as Mark, label: `${t.new} / ${t.added}` },
			{ mark: 'visited' as Mark, label: t.nb },
			{ mark: 'bad' as Mark, label: t.erased },
			{ mark: 'done' as Mark, label: t.max },
		],
	};
}

/** Step indices of the heap and BST demos shown as static figures. */
export function treeFigureSteps() {
	const h = collect(heapDemo.run(heapDemo.example, 'en'));
	const b = collect(bstDemo.run(bstDemo.example, 'en'));
	const hi = (p: (m: string, v: Record<string, unknown>) => boolean) => h.findIndex((s) => p(s.msg, (s.vars ?? {}) as Record<string, unknown>));
	return {
		heapTotal: h.length,
		upCmp7: hi((m, v) => m === 'up.cmp' && v.i === 3),
		upStop7: hi((m, v) => m === 'up.stop' && v.i === 1),
		popMove: hi((m) => m === 'pop.move'),
		downCmp: hi((m) => m === 'down.cmp'),
		heapDone: h.length - 1,
		bstTotal: b.length,
		bstFirst: b.findIndex((s) => s.msg === 'bst.left'),
		bstDone: b.length - 1,
	};
}
