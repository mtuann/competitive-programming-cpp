/**
 * Area tiles: one looping micro-illustration per curriculum area, rendered to SVG markup at build time.
 *
 * Shared visual language (all tiles, viewBox 0 0 200 200, content inside about 24..176):
 * - ink strokes 2.5 (primary) and 1.5 (secondary), round caps and joins;
 * - nodes are circles r 7.5 (2.5 ink stroke), cells and bars are rounded rects (rx 3.5-4);
 * - the area color marks what the algorithm has done; soft ink marks what it has not touched yet;
 * - one 8 s loop for every tile: build-up from about t = 0.05, hold, then a calm rewind at t = 0.88-0.96.
 * Colors come from CSS variables (--a for the area color, --at-ink / --at-soft / --at-node), so the same
 * markup works in light and dark themes.
 */
import { encodeTracks, styleAttr, valueAt, type Key, type Tracks } from './track';
import {
	binarySearchProbes,
	bfs,
	buildTrie,
	convexHull,
	earliestEndGreedy,
	edmondsKarp,
	gridPaths,
	pascal,
	rng,
	segmentUpdatePath,
	sieve,
	tidyLayout,
	type FlowEdge,
	type Pt,
} from './motifs';

export type Lang = 'en' | 'vi';

import { R0, R1 } from './tiles-constants';
export { CYCLE_MS, R0, R1 } from './tiles-constants';

export const AREA_LABEL: Record<string, { en: string; vi: string }> = {
	foundations: {
		en: 'Binary search halving a sorted range until it finds the target',
		vi: 'Tìm kiếm nhị phân chia đôi dãy đã sắp xếp cho tới khi gặp giá trị cần tìm',
	},
	'data-structures': {
		en: 'Segment tree point updates lighting the path from a leaf to the root',
		vi: 'Cập nhật một điểm trên segment tree: đường từ lá lên gốc sáng dần',
	},
	graphs: {
		en: 'Breadth-first search spreading from the source layer by layer',
		vi: 'BFS lan từ đỉnh nguồn ra từng lớp',
	},
	dp: {
		en: 'A dynamic programming table filled cell by cell from its top and left neighbors',
		vi: 'Bảng quy hoạch động được điền từng ô từ ô bên trên và ô bên trái',
	},
	greedy: {
		en: 'Interval scheduling: a sweep picks every interval that ends earliest and fits',
		vi: 'Xếp lịch đoạn: chọn đoạn kết thúc sớm nhất mà không chồng lên đoạn đã chọn',
	},
	math: {
		en: 'The sieve of Eratosthenes crossing out multiples until only primes remain',
		vi: 'Sàng Eratosthenes gạch bỏ các bội số cho tới khi chỉ còn số nguyên tố',
	},
	combinatorics: {
		en: "Pascal's triangle built row by row; its odd entries form a Sierpinski pattern",
		vi: 'Tam giác Pascal dựng từng hàng; các số lẻ tạo thành hình Sierpinski',
	},
	strings: {
		en: 'Words inserted into a trie, reusing shared prefixes',
		vi: 'Chèn từng từ vào trie, dùng lại các tiền tố chung',
	},
	geometry: {
		en: 'A convex hull wrapped around a set of points',
		vi: 'Bao lồi được bọc quanh một tập điểm',
	},
	advanced: {
		en: 'Max flow pushed along augmenting paths, ending at the minimum cut',
		vi: 'Luồng cực đại đẩy theo các đường tăng luồng, kết thúc ở lát cắt nhỏ nhất',
	},
};

export interface TileMarkup {
	/** Inner SVG markup for viewBox 0 0 200 200. */
	body: string;
	/** Loop time of the still frame (reduced motion, no JS, first paint). */
	still: number;
	/** Every animated element's tracks, for the seamless-loop test. */
	tracks: Tracks[];
}

type Attrs = Record<string, string | number | undefined>;

const n2 = (v: number) => Math.round(v * 100) / 100;

/** Element builder bound to one tile's still time; collects the tracks it emits. */
function builder(still: number) {
	const tracks: Tracks[] = [];
	const el = (tag: string, attrs: Attrs, tr?: Tracks, inner = ''): string => {
		if (attrs.pathLength === 1) attrs = { ...attrs, class: `${attrs.class ?? ''} at-draw`.trim() };
		const a = Object.entries(attrs)
			.filter(([, v]) => v !== undefined)
			.map(([k, v]) => `${k}="${typeof v === 'number' ? n2(v) : v}"`);
		if (tr && Object.keys(tr).length) {
			tracks.push(tr);
			const style = styleAttr(tr, still);
			a.push(`data-a="${encodeTracks(tr)}"`);
			if (style) a.push(`style="${style}"`);
		}
		return inner || tag === 'g' ? `<${tag} ${a.join(' ')}>${inner}</${tag}>` : `<${tag} ${a.join(' ')}/>`;
	};
	return { el, tracks };
}

// ---------------------------------------------------------------- key helpers

/** Opacity: hidden, fades in over `fade` at t0, stays until the rewind. */
const showFrom = (t0: number, fade = 0.035): Key[] => [
	[t0, 0],
	[t0 + fade, 1],
	[R0, 1],
	[R1, 0],
];
/** Opacity: visible only in [t0, t1]. */
const window_ = (t0: number, t1: number, fade = 0.03, peak = 1): Key[] => [
	[t0, 0],
	[t0 + fade, peak],
	[t1, peak],
	[t1 + fade, 0],
];
/** Scale pop on appearance: 0.4 -> 1.12 -> 1. */
const popAt = (t0: number): Key[] => [
	[t0, 0.4],
	[t0 + 0.03, 1.12],
	[t0 + 0.055, 1],
];
/** Draw a pathLength=1 stroke from t0 to t1, undraw at the end of the rewind (while it is hidden). */
const drawFrom = (t0: number, t1: number): Key[] => [
	[t0, 1],
	[t1, 0],
	[R1, 0],
	[R1 + 0.02, 1],
];
/** Short halo pulse: grows and fades. */
const pulseKeys = (t0: number, dur = 0.12): Tracks => ({
	o: [
		[t0, 0],
		[t0 + 0.02, 1],
		[t0 + dur, 0],
	],
	s: [
		[t0, 0.6],
		[t0 + dur, 1.5],
	],
});

/** Inverse of the smoothstep ease (for syncing events to an eased sweep). */
function invEase(y: number): number {
	let lo = 0;
	let hi = 1;
	for (let i = 0; i < 40; i++) {
		const m = (lo + hi) / 2;
		if (m * m * (3 - 2 * m) < y) lo = m;
		else hi = m;
	}
	return (lo + hi) / 2;
}

// ---------------------------------------------------------------- foundations: binary search

function foundations(): TileMarkup {
	const still = 0.4;
	const { el, tracks } = builder(still);
	const n = 9;
	const pitch = 17;
	const w = 12;
	const x0 = 100 - ((n - 1) * pitch + w) / 2;
	const base = 146;
	const heights = Array.from({ length: n }, (_, i) => 22 + i * 11.5);
	const target = 7;
	const probes = binarySearchProbes(heights, heights[target]!);
	const bx = (i: number) => x0 + i * pitch;
	const T = probes.map((_, k) => 0.12 + k * 0.21);
	const out: string[] = [];

	// target level: a dashed guide the probes are compared against
	const ty = base - heights[target]!;
	out.push(
		el(
			'path',
			{ d: `M22 ${ty}H178`, class: 'at-line at-thin at-dash' },
			{
				o: [
					[0.02, 0],
					[0.08, 0.9],
					[R0, 0.9],
					[R1, 0],
				],
			},
		),
	);

	// when each bar leaves the search range (dimmed until the rewind)
	const outAt = new Array<number>(n).fill(Infinity);
	probes.forEach((p, k) => {
		if (p.cmp === 0) return;
		const nlo = p.cmp < 0 ? p.mid + 1 : p.lo;
		const nhi = p.cmp < 0 ? p.hi : p.mid - 1;
		for (let i = p.lo; i <= p.hi; i++) if ((i < nlo || i > nhi) && outAt[i] === Infinity) outAt[i] = T[k]! + 0.11;
	});
	for (let i = 0; i < n; i++) {
		const h = heights[i]!;
		const dim: Key[] | undefined =
			outAt[i] === Infinity
				? undefined
				: [
						[outAt[i]!, 1],
						[outAt[i]! + 0.05, 0.28],
						[R0, 0.28],
						[R1, 1],
					];
		out.push(el('rect', { x: bx(i), y: base - h, width: w, height: h, rx: 3.5, class: 'at-soft' }, dim ? { o: dim } : undefined));
		// range rail under the bar: lit while the bar is still in the search range
		out.push(el('rect', { x: bx(i), y: base + 8, width: w, height: 4, rx: 2, class: 'at-soft' }));
		out.push(
			el(
				'rect',
				{ x: bx(i), y: base + 8, width: w, height: 4, rx: 2, class: 'at-fill' },
				{
					o: dim
						? [
								[0, 0],
								[0.04, 1],
								[outAt[i]!, 1],
								[outAt[i]! + 0.05, 0],
							]
						: showFrom(0.04, 0.04),
				},
			),
		);
	}
	// probes: the probed bar lights up; the last one is the hit and stays lit with a pulse
	probes.forEach((p, k) => {
		const i = p.mid;
		const h = heights[i]!;
		const hit = p.cmp === 0;
		out.push(
			el(
				'rect',
				{ x: bx(i), y: base - h, width: w, height: h, rx: 3.5, class: 'at-fill' },
				{ o: hit ? showFrom(T[k]!, 0.04) : window_(T[k]!, T[k]! + 0.12, 0.035) },
			),
		);
		if (hit) {
			out.push(
				el(
					'rect',
					{ x: bx(i) - 4, y: base - h - 4, width: w + 8, height: h + 8, rx: 6, class: 'at-ring' },
					pulseKeys(T[k]! + 0.04, 0.16),
				),
			);
		}
	});
	// the probe caret below the rail
	const cx = bx(probes[0]!.mid) + w / 2;
	const caretX: Key[] = [[0, 0]];
	probes.forEach((p, k) => {
		const dx = bx(p.mid) - bx(probes[0]!.mid);
		caretX.push([T[k]! - 0.06, caretX[caretX.length - 1]![1]], [T[k]! - 0.005, dx]);
	});
	caretX.push([R0, caretX[caretX.length - 1]![1]], [R1, 0]);
	out.push(
		el(
			'path',
			{ d: `M${cx} ${base + 18}l6 8h-12z`, class: 'at-fill at-join' },
			{ x: caretX.slice(1) },
		),
	);
	return { body: out.join(''), still, tracks };
}

// ---------------------------------------------------------------- data structures: segment tree update

function dataStructures(): TileMarkup {
	const still = 0.36;
	const { el, tracks } = builder(still);
	const n = 8;
	const ys = [40, 78, 116, 156];
	const leafX = (i: number) => 30 + i * 20;
	const pos = new Map<number, Pt>();
	for (let i = 0; i < n; i++) pos.set(n + i, [leafX(i), ys[3]!]);
	for (let v = n - 1; v >= 1; v--) {
		const d = Math.floor(Math.log2(v));
		pos.set(v, [(pos.get(2 * v)![0] + pos.get(2 * v + 1)![0]) / 2, ys[d]!]);
	}
	const out: string[] = [];
	const edges: string[] = [];
	for (let v = 2; v < 2 * n; v++) {
		const [x1, y1] = pos.get(v >> 1)!;
		const [x2, y2] = pos.get(v)!;
		edges.push(`M${x1} ${y1}L${x2} ${y2}`);
	}
	out.push(el('path', { d: edges.join(''), class: 'at-ink at-thin' }));
	const nodeShape = (v: number, cls: string, tr?: Tracks, grow = 0) => {
		const [x, y] = pos.get(v)!;
		if (v >= n) return el('rect', { x: x - 7 - grow, y: y - 7 - grow, width: 14 + 2 * grow, height: 14 + 2 * grow, rx: 4 + grow / 2, class: cls }, tr);
		return el('circle', { cx: x, cy: y, r: 7.5 + grow, class: cls }, tr);
	};
	for (let v = 1; v < 2 * n; v++) out.push(nodeShape(v, 'at-node'));

	const updates = [
		{ leaf: 5, t0: 0.08, t1: 0.46 },
		{ leaf: 2, t0: 0.5, t1: R0 },
	];
	const lines: string[] = [];
	const fills: string[] = [];
	for (const u of updates) {
		const path = segmentUpdatePath(n, u.leaf);
		const step = 0.06;
		const end = u.t1 === R0 ? R1 : u.t1 + 0.035;
		const fadeOut = (t: number): Key[] => [
			[t, 0],
			[t + 0.03, 1],
			[u.t1, 1],
			[end, 0],
		];
		path.forEach((v, k) => {
			const t = u.t0 + k * step;
			if (k > 0) {
				const [x1, y1] = pos.get(path[k - 1]!)!;
				const [x2, y2] = pos.get(v)!;
				lines.push(
					el(
						'path',
						{ d: `M${x1} ${y1}L${x2} ${y2}`, class: 'at-line', pathLength: 1 },
						{
							d: [
								[t - step + 0.015, 1],
								[t, 0],
								[end, 0],
								[end + 0.01, 1],
							],
							o: fadeOut(t - step + 0.012),
						},
					),
				);
			}
			fills.push(nodeShape(v, 'at-fill', { o: fadeOut(t), s: popAt(t) }));
			if (k === 0 || k === path.length - 1) fills.push(nodeShape(v, 'at-halo', pulseKeys(t, 0.14), 4));
		});
	}
	return { body: out.join('') + lines.join('') + fills.join(''), still, tracks };
}

// ---------------------------------------------------------------- graphs: BFS wave

function graphs(): TileMarkup {
	const still = 0.47;
	const { el, tracks } = builder(still);
	const P: Pt[] = [
		[38, 100],
		[78, 54],
		[84, 104],
		[72, 152],
		[122, 38],
		[126, 90],
		[118, 140],
		[164, 60],
		[166, 112],
		[152, 162],
	];
	const E: [number, number][] = [
		[0, 1],
		[0, 2],
		[0, 3],
		[1, 2],
		[1, 4],
		[2, 5],
		[2, 6],
		[3, 6],
		[4, 5],
		[4, 7],
		[5, 8],
		[6, 9],
		[7, 8],
		[8, 9],
		[5, 6],
	];
	const { dist, parent } = bfs(P.length, E, 0);
	const tL = (l: number) => 0.1 + l * 0.15;
	const out: string[] = [];
	// expanding wave front from the source
	for (const off of [0, 0.22]) {
		out.push(
			el(
				'circle',
				{ cx: P[0]![0], cy: P[0]![1], r: 150, class: 'at-wave' },
				{
					s: [
						[0.08 + off, 0.04],
						[0.62 + off, 1],
						[0.9, 1],
						[0.91, 0.04],
					],
					o: [
						[0.08 + off, 0],
						[0.12 + off, 0.55],
						[0.62 + off, 0],
					],
				},
			),
		);
	}
	out.push(el('path', { d: E.map(([u, v]) => `M${P[u]![0]} ${P[u]![1]}L${P[v]![0]} ${P[v]![1]}`).join(''), class: 'at-ink at-thin' }));
	// BFS tree edges draw from parent to child as the wave reaches the child
	P.forEach((_, v) => {
		const p = parent[v]!;
		if (p < 0) return;
		const t = tL(dist[v]!);
		out.push(
			el(
				'path',
				{ d: `M${P[p]![0]} ${P[p]![1]}L${P[v]![0]} ${P[v]![1]}`, class: 'at-line', pathLength: 1 },
				{ d: drawFrom(t - 0.1, t), o: showFrom(t - 0.1, 0.01) },
			),
		);
	});
	P.forEach(([x, y], v) => {
		const t = tL(dist[v]!);
		out.push(el('circle', { cx: x, cy: y, r: 7.5, class: 'at-node' }));
		// frontier halo: only the newest layer glows
		out.push(
			el(
				'circle',
				{ cx: x, cy: y, r: 13, class: 'at-halo' },
				{
					o: [
						[t - 0.01, 0],
						[t + 0.03, 1],
						[t + 0.15, 1],
						[t + 0.21, 0],
					],
				},
			),
		);
		out.push(el('circle', { cx: x, cy: y, r: 7.5, class: 'at-fill' }, { o: showFrom(t - 0.01, 0.03), s: popAt(t - 0.01) }));
	});
	return { body: out.join(''), still, tracks };
}

// ---------------------------------------------------------------- dp: table filling

function dp(): TileMarkup {
	const still = 0.5;
	const { el, tracks } = builder(still);
	const R = 5;
	const C = 5;
	const cell = 22;
	const pitch = 27;
	const x0 = 100 - ((C - 1) * pitch + cell) / 2;
	const y0 = 100 - ((R - 1) * pitch + cell) / 2;
	const vals = gridPaths(R, C);
	const max = vals[R - 1]![C - 1]!;
	const level = (v: number) => 0.42 + 0.58 * (Math.log(v) / Math.log(max));
	const cx = (j: number) => x0 + j * pitch;
	const cy = (i: number) => y0 + i * pitch;
	const out: string[] = [];
	const times: number[][] = vals.map((row) => row.map(() => 0));
	let k = 0;
	for (let i = 0; i < R; i++)
		for (let j = 0; j < C; j++) {
			if (i === 0 || j === 0) times[i]![j] = 0.05 + (i + j) * 0.012;
			else times[i]![j] = 0.15 + k++ * 0.042;
		}
	for (let i = 0; i < R; i++)
		for (let j = 0; j < C; j++) {
			out.push(el('rect', { x: cx(j), y: cy(i), width: cell, height: cell, rx: 4, class: 'at-soft' }));
			const t = times[i]![j]!;
			const lv = level(vals[i]![j]!);
			out.push(
				el(
					'rect',
					{ x: cx(j), y: cy(i), width: cell, height: cell, rx: 4, class: 'at-fill' },
					{
						o: [
							[t, 0],
							[t + 0.03, lv],
							[R0, lv],
							[R1, 0],
						],
						s: popAt(t),
					},
				),
			);
		}
	// cursor ring + the two dependency arrows, riding along the inner cells
	const inner: [number, number][] = [];
	for (let i = 1; i < R; i++) for (let j = 1; j < C; j++) inner.push([i, j]);
	const xs: Key[] = [];
	const ys: Key[] = [];
	inner.forEach(([i, j], q) => {
		const t = times[i]![j]!;
		const dx = (j - 1) * pitch;
		const dy = (i - 1) * pitch;
		if (q > 0) {
			xs.push([t - 0.022, xs[xs.length - 1]![1]]);
			ys.push([t - 0.022, ys[ys.length - 1]![1]]);
		}
		xs.push([t - 0.004, dx]);
		ys.push([t - 0.004, dy]);
	});
	const last = times[R - 1]![C - 1]!;
	const move: Tracks = {
		x: [...xs, [R0, xs[xs.length - 1]![1]], [R1, 0]],
		y: [...ys, [R0, ys[ys.length - 1]![1]], [R1, 0]],
		o: window_(0.12, last + 0.04, 0.03),
	};
	const fx = cx(1);
	const fy = cy(1);
	const h = cell / 2;
	const arrows =
		// from the center of the cell above to the top edge of the current cell
		`M${fx + h} ${fy - pitch + h}V${fy + 1}m-4 -4.5l4 4.5l4 -4.5` +
		// from the center of the cell on the left to its left edge
		`M${fx - pitch + h} ${fy + h}H${fx + 1}m-4.5 -4l4.5 4l-4.5 4`;
	const dots = el('circle', { cx: fx + h, cy: fy - pitch + h, r: 2.6, class: 'at-strongf' }) + el('circle', { cx: fx - pitch + h, cy: fy + h, r: 2.6, class: 'at-strongf' });
	out.push(
		el(
			'g',
			{ class: 'at-mover' },
			move,
			el('rect', { x: fx - 3, y: fy - 3, width: cell + 6, height: cell + 6, rx: 6.5, class: 'at-line' }) + el('path', { d: arrows, class: 'at-strong' }) + dots,
		),
	);
	return { body: out.join(''), still, tracks };
}

// ---------------------------------------------------------------- greedy: interval scheduling

function greedy(): TileMarkup {
	const still = 0.6;
	const { el, tracks } = builder(still);
	const I: [number, number][] = [
		[0, 3],
		[1, 5],
		[2, 8],
		[3.6, 5.6],
		[4.4, 7],
		[6, 9],
		[7.4, 10.4],
		[9.6, 12],
	];
	const decisions = earliestEndGreedy(I);
	const X = (u: number) => 28 + u * 12;
	// rows in a scattered order, so the stack does not read as a staircase
	const ROW = [3, 0, 5, 1, 7, 2, 6, 4];
	const rowY = (i: number) => 32 + ROW[i]! * 13.5;
	const laneY = 160;
	const sweep0 = 0.08;
	const sweep1 = 0.76;
	const tAt = (u: number) => sweep0 + (sweep1 - sweep0) * invEase(u / 12);
	const out: string[] = [];
	// the lane the picked intervals drop into
	out.push(el('rect', { x: 22, y: laneY - 9, width: 156, height: 18, rx: 9, class: 'at-tray' }));
	// sweep line
	out.push(
		el(
			'path',
			{ d: `M${X(0)} 22V${laneY + 13}`, class: 'at-line at-thin at-dash2' },
			{
				x: [
					[sweep0, 0],
					[sweep1, X(12) - X(0)],
					[R0, X(12) - X(0)],
					[R1, 0],
				],
				o: [
					[sweep0 - 0.03, 0],
					[sweep0, 1],
					[sweep1, 1],
					[sweep1 + 0.04, 0],
				],
			},
		),
	);
	for (const { i, picked } of decisions) {
		const [s, e] = I[i]!;
		const y = rowY(i);
		const td = tAt(e);
		const bar = (cls: string, tr?: Tracks) => el('rect', { x: X(s) + 1, y: y - 4.5, width: X(e) - X(s) - 2, height: 9, rx: 4.5, class: cls }, tr);
		if (picked) {
			const g: Tracks = {
				y: [
					[td + 0.03, 0],
					[td + 0.1, laneY - y],
					[R0, laneY - y],
					[R1, 0],
				],
			};
			out.push(el('g', { class: 'at-mover' }, g, bar('at-bar') + bar('at-fill', { o: showFrom(td, 0.03) })));
		} else {
			out.push(
				bar('at-bar', {
					o: [
						[td, 1],
						[td + 0.04, 0.3],
						[R0, 0.3],
						[R1, 1],
					],
				}),
			);
		}
	}
	return { body: out.join(''), still, tracks };
}

// ---------------------------------------------------------------- math: sieve of Eratosthenes

function math(): TileMarkup {
	const still = 0.87;
	const { el, tracks } = builder(still);
	const N = 36;
	const cols = 6;
	const cell = 19;
	const pitch = 23;
	const x0 = 100 - ((cols - 1) * pitch + cell) / 2;
	const y0 = 100 - ((N / cols - 1) * pitch + cell) / 2;
	const at = (k: number): Pt => [x0 + ((k - 1) % cols) * pitch, y0 + Math.floor((k - 1) / cols) * pitch];
	const { rounds, primes } = sieve(N);
	const crossT = new Map<number, number>();
	const primeT = new Map<number, number>();
	const ring: { p: number; t0: number; t1: number }[] = [];
	let cur = 0.06;
	for (const { p, crosses } of rounds) {
		primeT.set(p, cur);
		const step = Math.min(0.035, Math.max(0.011, 0.18 / crosses.length));
		crosses.forEach((m, q) => crossT.set(m, cur + 0.04 + q * step));
		const end = cur + 0.04 + (crosses.length - 1) * step + 0.04;
		ring.push({ p, t0: cur, t1: end });
		cur = end + 0.03;
	}
	primes.filter((p) => !primeT.has(p)).forEach((p, q) => primeT.set(p, cur + q * 0.014));
	const out: string[] = [];
	for (let k = 1; k <= N; k++) {
		const [x, y] = at(k);
		const ct = crossT.get(k);
		out.push(
			el(
				'rect',
				{ x, y, width: cell, height: cell, rx: 4, class: 'at-soft', opacity: k === 1 ? 0.35 : undefined },
				ct === undefined
					? undefined
					: {
							o: [
								[ct, 1],
								[ct + 0.03, 0.35],
								[R0, 0.35],
								[R1, 1],
							],
						},
			),
		);
		if (ct !== undefined) {
			out.push(
				el(
					'path',
					{ d: `M${x + cell - 5} ${y + 5}L${x + 5} ${y + cell - 5}`, class: 'at-ink at-cross', pathLength: 1 },
					{ d: drawFrom(ct, ct + 0.025), o: showFrom(ct - 0.005, 0.005) },
				),
			);
		}
		const pt = primeT.get(k);
		if (pt !== undefined) {
			out.push(el('rect', { x, y, width: cell, height: cell, rx: 4, class: 'at-fill' }, { o: showFrom(pt, 0.03), s: popAt(pt) }));
		}
	}
	for (const r of ring) {
		const [x, y] = at(r.p);
		out.push(el('rect', { x: x - 3.5, y: y - 3.5, width: cell + 7, height: cell + 7, rx: 6.5, class: 'at-line at-thin' }, { o: window_(r.t0, r.t1, 0.03) }));
	}
	return { body: out.join(''), still, tracks };
}

// ---------------------------------------------------------------- combinatorics: Pascal's triangle

function combinatorics(): TileMarkup {
	const still = 0.78;
	const { el, tracks } = builder(still);
	const rows = pascal(8);
	const pitch = 20.5;
	const dy = 19.5;
	const y0 = 100 - ((rows.length - 1) * dy) / 2;
	const P = (r: number, j: number): Pt => [100 + (j - r / 2) * pitch, y0 + r * dy];
	const tRow = (r: number) => 0.06 + r * 0.075;
	const out: string[] = [];
	const nodes: string[] = [];
	rows.forEach((row, r) => {
		const t = tRow(r);
		// the lines from each entry to the two entries above it, one path per row
		if (r > 0) {
			const d = row
				.flatMap((_, j) =>
					[j - 1, j]
						.filter((pj) => pj >= 0 && pj < rows[r - 1]!.length)
						.map((pj) => {
							const [px, py] = P(r - 1, pj);
							const [x, y] = P(r, j);
							return `M${n2(px)} ${n2(py)}L${n2(x)} ${n2(y)}`;
						}),
				)
				.join('');
			out.push(el('path', { d, class: 'at-ink at-thin' }, { o: showFrom(t - 0.03, 0.04) }));
		}
		row.forEach((v, j) => {
			const [x, y] = P(r, j);
			const tj = t + j * 0.006;
			const odd = v % 2 === 1;
			nodes.push(el('circle', { cx: x, cy: y, r: 7, class: odd ? 'at-fill' : 'at-node' }, { o: showFrom(tj, 0.03), s: popAt(tj) }));
		});
	});
	return { body: out.join('') + nodes.join(''), still, tracks };
}

// ---------------------------------------------------------------- strings: trie insertion

function strings(): TileMarkup {
	const still = 0.84;
	const { el, tracks } = builder(still);
	const words = ['tea', 'ten', 'to', 'in', 'inn', 'ted'];
	const { nodes, inserts } = buildTrie(words);
	const lay = tidyLayout(nodes.map((n) => n.children));
	const leaves = Math.max(...lay.map((p) => p.x)) + 1;
	const pitch = Math.min(32, 148 / Math.max(1, leaves - 1));
	const P: Pt[] = lay.map((p) => [100 + (p.x - (leaves - 1) / 2) * pitch, 36 + p.depth * 40]);
	const hop = 0.028;
	const slot = 0.125;
	const created = new Map<number, number>([[0, 0]]);
	const terminalAt = new Map<number, number>();
	const visits: { v: number; t: number }[] = [];
	const dotX: Key[] = [];
	const dotY: Key[] = [];
	const dotO: Key[] = [];
	inserts.forEach((ins, w) => {
		const t0 = 0.06 + w * slot;
		ins.path.forEach((v, k) => {
			const t = t0 + k * hop;
			if (!created.has(v)) created.set(v, t);
			visits.push({ v, t });
			const [x, y] = P[v]!;
			if (k > 0) {
				dotX.push([t - hop + 0.004, P[ins.path[k - 1]!]![0] - P[0]![0]]);
				dotY.push([t - hop + 0.004, P[ins.path[k - 1]!]![1] - P[0]![1]]);
			}
			dotX.push([t, x - P[0]![0]]);
			dotY.push([t, y - P[0]![1]]);
		});
		const tEnd = t0 + (ins.path.length - 1) * hop;
		terminalAt.set(ins.path[ins.path.length - 1]!, terminalAt.get(ins.path[ins.path.length - 1]!) ?? tEnd);
		dotO.push([t0 - 0.006, 0], [t0 + 0.006, 1], [tEnd + 0.008, 1], [tEnd + 0.024, 0]);
		// jump back to the root while hidden
		dotX.push([tEnd + 0.025, 0]);
		dotY.push([tEnd + 0.025, 0]);
	});
	const out: string[] = [];
	const top: string[] = [];
	nodes.forEach((n) => {
		if (n.parent < 0) return;
		const t = created.get(n.id)!;
		const [px, py] = P[n.parent]!;
		const [x, y] = P[n.id]!;
		out.push(el('path', { d: `M${px} ${py}L${x} ${y}`, class: 'at-ink', pathLength: 1 }, { d: drawFrom(t - hop + 0.004, t), o: showFrom(t - hop, 0.01) }));
	});
	nodes.forEach((n) => {
		const [x, y] = P[n.id]!;
		if (n.id === 0) {
			top.push(el('circle', { cx: x, cy: y, r: 7.5, class: 'at-node' }));
			return;
		}
		const t = created.get(n.id)!;
		top.push(el('circle', { cx: x, cy: y, r: 7.5, class: 'at-node' }, { o: showFrom(t, 0.025), s: popAt(t) }));
		const tt = terminalAt.get(n.id);
		if (tt !== undefined) {
			top.push(el('circle', { cx: x, cy: y, r: 7.5, class: 'at-fill' }, { o: showFrom(tt, 0.03), s: popAt(tt) }));
		}
	});
	// prefix reuse: an existing node the dot passes through flashes a halo
	const flashes: string[] = [];
	const reuse: string[] = [];
	for (const { v, t } of visits) {
		if (created.get(v)! >= t - 1e-9 && v !== 0) continue;
		const [x, y] = P[v]!;
		flashes.push(el('circle', { cx: x, cy: y, r: 12, class: 'at-halo' }, { o: window_(t - 0.012, t + 0.025, 0.015) }));
		const par = nodes[v]!.parent;
		if (par >= 0) {
			const [px, py] = P[par]!;
			reuse.push(el('path', { d: `M${px} ${py}L${x} ${y}`, class: 'at-line' }, { o: window_(t - hop + 0.004, t + 0.03, 0.012) }));
		}
	}
	const [rx, ry] = P[0]!;
	const dot = el('circle', { cx: rx, cy: ry, r: 5, class: 'at-dot' }, { x: dotX, y: dotY, o: dotO });
	return { body: flashes.join('') + out.join('') + reuse.join('') + top.join('') + dot, still, tracks };
}

// ---------------------------------------------------------------- geometry: convex hull

function geometry(): TileMarkup {
	const still = 0.8;
	const { el, tracks } = builder(still);
	const rand = rng(11);
	const pts: Pt[] = [];
	for (let tries = 0; pts.length < 17 && tries < 2000; tries++) {
		const a = rand() * Math.PI * 2;
		const r = Math.sqrt(rand());
		const p: Pt = [100 + Math.cos(a) * r * 72, 100 + Math.sin(a) * r * 64];
		if (pts.every(([x, y]) => Math.hypot(x - p[0], y - p[1]) > 19)) pts.push(p);
	}
	const hull = convexHull(pts);
	const hp = hull.map((i) => pts[i]!);
	const segLen = hp.map((p, k) => Math.hypot(hp[(k + 1) % hp.length]![0] - p[0], hp[(k + 1) % hp.length]![1] - p[1]));
	const per = segLen.reduce((a, b) => a + b, 0);
	const t0 = 0.08;
	const span = 0.58;
	const tv = (k: number) => t0 + (span * k) / hp.length;
	const dKeys: Key[] = [];
	const xs: Key[] = [];
	const ys: Key[] = [];
	let acc = 0;
	for (let k = 0; k <= hp.length; k++) {
		dKeys.push([tv(k), 1 - acc / per]);
		const p = hp[k % hp.length]!;
		xs.push([tv(k), p[0] - hp[0]![0]]);
		ys.push([tv(k), p[1] - hp[0]![1]]);
		if (k < hp.length) acc += segLen[k]!;
	}
	const out: string[] = [];
	const poly = hp.map((p) => `${n2(p[0])} ${n2(p[1])}`).join('L');
	out.push(el('path', { d: `M${poly}Z`, class: 'at-area' }, { o: showFrom(tv(hp.length), 0.06) }));
	out.push(
		el(
			'path',
			{ d: `M${poly}Z`, class: 'at-line', pathLength: 1 },
			{ d: [[0, 1], ...dKeys, [R1, 0], [R1 + 0.02, 1]], o: showFrom(t0 - 0.01, 0.01) },
		),
	);
	pts.forEach(([x, y]) => out.push(el('circle', { cx: x, cy: y, r: 3.5, class: 'at-pt' })));
	hp.forEach(([x, y], k) => {
		const t = tv(k);
		out.push(el('circle', { cx: x, cy: y, r: 6, class: 'at-fill' }, { o: showFrom(t, 0.02), s: popAt(t) }));
	});
	out.push(
		el(
			'circle',
			{ cx: hp[0]![0], cy: hp[0]![1], r: 9, class: 'at-pen' },
			{ x: [...xs, [R0, 0]], y: [...ys, [R0, 0]], o: window_(t0 - 0.03, tv(hp.length), 0.03) },
		),
	);
	return { body: out.join(''), still, tracks };
}

// ---------------------------------------------------------------- advanced: max flow / min cut

function advanced(): TileMarkup {
	const still = 0.8;
	const { el, tracks } = builder(still);
	const P: Pt[] = [
		[30, 100],
		[80, 50],
		[80, 150],
		[128, 50],
		[128, 150],
		[172, 100],
	];
	const E: FlowEdge[] = [
		{ u: 0, v: 1, cap: 3 },
		{ u: 0, v: 2, cap: 3 },
		{ u: 1, v: 3, cap: 3 },
		{ u: 1, v: 4, cap: 1 },
		{ u: 2, v: 4, cap: 2 },
		{ u: 3, v: 5, cap: 2 },
		{ u: 4, v: 5, cap: 3 },
	];
	const { augments, sourceSide } = edmondsKarp(P.length, E, 0, 5);
	const width = (cap: number) => 3 + cap * 1.9;
	const seg = (e: FlowEdge) => {
		// trim the pipe at the node rims so the round caps do not pile up inside the nodes
		const [x1, y1] = P[e.u]!;
		const [x2, y2] = P[e.v]!;
		const L = Math.hypot(x2 - x1, y2 - y1);
		const ux = (x2 - x1) / L;
		const uy = (y2 - y1) / L;
		const g = 12;
		return `M${n2(x1 + ux * g)} ${n2(y1 + uy * g)}L${n2(x2 - ux * g)} ${n2(y2 - uy * g)}`;
	};
	const slot = 0.19;
	const tA = (k: number) => 0.08 + k * slot;
	const hop = 0.045;
	const out: string[] = [];
	E.forEach((e) => out.push(el('path', { d: seg(e), class: 'at-pipe', 'stroke-width': width(e.cap) })));
	// flow fill per edge: grows as each augmenting particle passes
	const fill: Key[][] = E.map(() => [[0, 1]]);
	const level = E.map(() => 0);
	const dotX: Key[] = [];
	const dotY: Key[] = [];
	const dotO: Key[] = [];
	augments.forEach((a, k) => {
		const t0 = tA(k);
		a.nodes.forEach((v, q) => {
			const t = t0 + q * hop;
			if (q > 0) {
				dotX.push([t - hop, P[a.nodes[q - 1]!]![0] - P[0]![0]]);
				dotY.push([t - hop, P[a.nodes[q - 1]!]![1] - P[0]![1]]);
				const e = a.edges[q - 1]!;
				const before = level[e]!;
				level[e] = before + (E[e]!.u === a.nodes[q - 1] ? a.amount : -a.amount);
				fill[e]!.push([t - hop, 1 - before / E[e]!.cap], [t, 1 - level[e]! / E[e]!.cap]);
			}
			dotX.push([t, P[v]![0] - P[0]![0]]);
			dotY.push([t, P[v]![1] - P[0]![1]]);
		});
		const tEnd = t0 + (a.nodes.length - 1) * hop;
		dotO.push([t0 - 0.015, 0], [t0, 1], [tEnd, 1], [tEnd + 0.02, 0]);
		dotX.push([tEnd + 0.025, 0]);
		dotY.push([tEnd + 0.025, 0]);
	});
	const done = tA(augments.length - 1) + (augments[augments.length - 1]!.nodes.length - 1) * hop;
	E.forEach((e, i) => {
		const keys = fill[i]!;
		const fin = keys[keys.length - 1]![1];
		out.push(
			el(
				'path',
				{ d: seg(e), class: 'at-flow', 'stroke-width': width(e.cap) - 2.5, pathLength: 1 },
				{
					d: [...keys, [R1, fin], [R1 + 0.01, 1]],
					o: [
						[R0, 1],
						[R1, 0],
						[R1 + 0.02, 0],
						[R1 + 0.03, 1],
					],
				},
			),
		);
	});
	// minimum cut: a dashed line through the cut edges, drawn after the last augmenting path
	const cut = E.filter((e) => sourceSide[e.u] && !sourceSide[e.v]);
	const mids = cut.map((e) => [(P[e.u]![0] + P[e.v]![0]) / 2, (P[e.u]![1] + P[e.v]![1]) / 2] as const).sort((a, b) => a[1] - b[1]);
	if (mids.length >= 1) {
		const first = mids[0]!;
		const lastM = mids[mids.length - 1]!;
		const dx = lastM[0] - first[0];
		const dyv = lastM[1] - first[1];
		const L = Math.hypot(dx, dyv) || 1;
		const ext = 24;
		const a: Pt = mids.length > 1 ? [first[0] - (dx / L) * ext, first[1] - (dyv / L) * ext] : [first[0], first[1] - 40];
		const b: Pt = mids.length > 1 ? [lastM[0] + (dx / L) * ext, lastM[1] + (dyv / L) * ext] : [first[0], first[1] + 40];
		out.push(
			el(
				'path',
				{ d: `M${n2(a[0])} ${n2(a[1])}L${n2(b[0])} ${n2(b[1])}`, class: 'at-cut' },
				{ o: showFrom(done + 0.04, 0.04) },
			),
		);
	}
	P.forEach(([x, y], v) => {
		out.push(el('circle', { cx: x, cy: y, r: 8, class: 'at-node' }));
		if (sourceSide[v]) out.push(el('circle', { cx: x, cy: y, r: 8, class: 'at-fill' }, { o: showFrom(done + 0.06, 0.04) }));
	});
	out.push(el('circle', { cx: P[0]![0], cy: P[0]![1], r: 4.5, class: 'at-dot' }, { x: dotX, y: dotY, o: dotO }));
	return { body: out.join(''), still, tracks };
}

// ---------------------------------------------------------------- fallback for an area added later

function fallback(): TileMarkup {
	const still = 0.6;
	const { el, tracks } = builder(still);
	const out: string[] = [];
	const ring = Array.from({ length: 6 }, (_, k): Pt => [100 + 52 * Math.cos((k * Math.PI) / 3), 100 + 52 * Math.sin((k * Math.PI) / 3)]);
	out.push(el('path', { d: ring.map(([x, y]) => `M100 100L${n2(x)} ${n2(y)}`).join(''), class: 'at-ink at-thin' }));
	out.push(el('circle', { cx: 100, cy: 100, r: 9, class: 'at-fill' }));
	ring.forEach(([x, y], k) => {
		const t = 0.1 + k * 0.1;
		out.push(el('circle', { cx: x, cy: y, r: 7.5, class: 'at-node' }));
		out.push(el('circle', { cx: x, cy: y, r: 7.5, class: 'at-fill' }, { o: showFrom(t, 0.03), s: popAt(t) }));
	});
	return { body: out.join(''), still, tracks };
}

const TILES: Record<string, () => TileMarkup> = {
	foundations,
	'data-structures': dataStructures,
	graphs,
	dp,
	greedy,
	math,
	combinatorics,
	strings,
	geometry,
	advanced,
};

const cache = new Map<string, TileMarkup>();

/** Markup of one area's tile (a generic tile for an area without its own motif). */
export function renderTile(area: string): TileMarkup {
	let m = cache.get(area);
	if (!m) {
		m = (TILES[area] ?? fallback)();
		cache.set(area, m);
	}
	return m;
}

export const HAS_MOTIF = (area: string) => area in TILES;

/** Accessible description of a tile in the page language. */
export function tileLabel(area: string, lang: Lang, title: string): string {
	const l = AREA_LABEL[area];
	return l ? `${title}: ${l[lang]}` : title;
}

/** Test hook: every track must have the same value at t = 0 and t = 1, so the loop is seamless. */
export function loopGap(tr: Tracks): number {
	if (tr.o && valueAt(tr.o, 0) < 1e-6 && valueAt(tr.o, 1) < 1e-6) return 0;
	let gap = 0;
	for (const keys of Object.values(tr)) if (keys) gap = Math.max(gap, Math.abs(valueAt(keys, 0) - valueAt(keys, 1)));
	return gap;
}
