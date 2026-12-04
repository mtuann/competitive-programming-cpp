/**
 * Attractor sets and the Buchi game of IOI 2017 Toy Train, on the graph-algo engine. Code = templates/math/attractor.cpp.
 * Arezou (A) wants the token on a charging station (R) infinitely often; Borzou (B) wants the opposite. Each round
 * computes Attr_A(charging) by a backward BFS with counters; if some station is outside, Attr_B(outside) is removed.
 * Owners and charging stations are fixed per vertex id (the example's for 0..7, then A on even ids, no charging),
 * because the engine's editor only edits edges. The vitest file attractor.test.ts checks every printed number.
 */
import template from '../../../../../templates/math/attractor.cpp?raw';
import { extractBlock, lineTable } from '../kit/stepper/code';
import { adjacency, Canvas, type GAStep, type GraphAlgoDef, type GraphInput, type Panel } from '../engines/graph-algo/types';

export const ATTR_CODE = extractBlock(template, 'vector<char> attractor(', 'int main()');
const L = lineTable(ATTR_CODE, {
	count: 'if (alive[u]) ++cnt[u];',
	seed: 'if (alive[v] && target[v]) in[v] = 1, q.push(v);',
	add: 'if (owner[u] == p || --cnt[u] == 0)',
	push: ['if (owner[u] == p || --cnt[u] == 0)', 'in[u] = 1;'],
	stop: 'if (!any) return alive;',
	opp: 'vector<char> b = attractor(radj, owner, 1 - p, rest, alive);',
	remove: 'if (b[v]) alive[v] = 0;',
});

/** 1 = Arezou (the player who wants the charging stations), 0 = Borzou, as in the task. */
const OWN = [1, 0, 1, 1, 0, 1, 1, 0];
const CHARGING = [1, 0, 0, 0, 1, 0, 0, 0];
export const ownerOf = (v: number) => (v < OWN.length ? OWN[v] : v % 2 === 0 ? 1 : 0);
export const chargingOf = (v: number) => (v < CHARGING.length ? CHARGING[v] === 1 : false);

const E = (u: number, v: number) => ({ u, v, w: 1 });
export const EXAMPLE: GraphInput = {
	n: 8,
	directed: true,
	weighted: false,
	edges: [E(0, 1), E(0, 4), E(1, 0), E(1, 2), E(2, 0), E(2, 3), E(3, 4), E(3, 6), E(4, 3), E(4, 5), E(5, 7), E(6, 3), E(7, 5)],
};

const name = (p: number) => (p === 1 ? 'Arezou' : 'Borzou');

export const messages = {
	en: {
		start: 'Round {round}. Letters under the stations: A = Arezou, B = Borzou, R = charging. Arezou wants to come back to a charging station forever; first compute Attr_A of the charging stations still in play.',
		seed: 'The target ({target}) is in the attractor of {who} by definition. The counters c = the edges out of each station that stay in play.',
		own: 'Edge {u} → {v} leads into the set and {u} belongs to {who}, who simply takes it: add {u}.',
		all: 'Edge {u} → {v} leads into the set and was the last edge of {u} still leading out (c = 0): {opp} cannot avoid the set from {u}, add {u}.',
		dec: 'Edge {u} → {v} leads into the set, but {u} belongs to {opp}, who still has c = {c} edge(s) out of the set: wait.',
		outside: 'Attr_A = {inside}. Outside: {rest}. From there Arezou can never reach a charging station again, whatever she does: Borzou wins there, and in Attr_B of it.',
		remove: 'Attr_B({rest}) = {lost}: Borzou can force the train there and keep it away from charging forever. Remove these stations and start again: the charging stations among them no longer help.',
		win: 'Every station still in play is in Attr_A: Arezou can always come back to a charging station. Arezou wins from {won}; Borzou wins from {lost}.',
	},
	vi: {
		start: 'Vòng {round}. Chữ dưới mỗi ga: A = Arezou, B = Borzou, R = trạm sạc. Arezou muốn quay lại trạm sạc mãi mãi; trước hết tính Attr_A của các trạm sạc còn trong cuộc chơi.',
		seed: 'Tập đích ({target}) thuộc tập hút của {who} theo định nghĩa. Bộ đếm c = số cạnh đi ra từ mỗi ga còn ở trong cuộc chơi.',
		own: 'Cạnh {u} → {v} đi vào tập và {u} thuộc {who}, người chỉ cần chọn cạnh đó: thêm {u}.',
		all: 'Cạnh {u} → {v} đi vào tập và là cạnh cuối cùng của {u} còn đi ra ngoài (c = 0): {opp} không tránh được tập từ {u}, thêm {u}.',
		dec: 'Cạnh {u} → {v} đi vào tập, nhưng {u} thuộc {opp}, người vẫn còn c = {c} cạnh đi ra ngoài tập: chờ.',
		outside: 'Attr_A = {inside}. Bên ngoài: {rest}. Từ đó Arezou không bao giờ tới được trạm sạc nữa, dù chơi thế nào: Borzou thắng ở đó, và cả trong Attr_B của tập đó.',
		remove: 'Attr_B({rest}) = {lost}: Borzou ép được tàu tới đó và giữ nó tránh xa trạm sạc mãi mãi. Bỏ các ga này và làm lại: các trạm sạc trong số đó không còn giúp được gì.',
		win: 'Mọi ga còn trong cuộc chơi đều thuộc Attr_A: Arezou luôn quay lại được trạm sạc. Arezou thắng từ {won}; Borzou thắng từ {lost}.',
	},
};

const list = (xs: number[]) => (xs.length ? `{${xs.join(', ')}}` : '∅');

/**
 * Every step of the repeated attractors. result: { win, rounds, firstAttr } on the last step
 * (firstAttr = Attr_A of the first round, to show that it is not the answer).
 */
export function* attractorSteps(g: GraphInput): Generator<GAStep> {
	const n = g.n;
	const adj = adjacency(g);
	const radj: { from: number; id: number }[][] = Array.from({ length: n }, () => []);
	adj.forEach((arcs, u) => arcs.forEach((a) => radj[a.to].push({ from: u, id: a.id })));
	const c = new Canvas(g);
	const alive = Array(n).fill(true);
	const owner = Array.from({ length: n }, (_, v) => ownerOf(v));
	const lab = (v: number, cnt?: number) => `${owner[v] ? 'A' : 'B'}${chargingOf(v) ? '·R' : ''}${cnt === undefined ? '' : ` c=${cnt}`}`;
	const removed: number[] = [];
	let firstAttr: number[] | null = null;
	let round = 0;
	for (let v = 0; v < n; v += 1) c.sub[v] = lab(v);

	// one attractor, yielding its steps; returns the membership array
	function* attr(p: number, target: boolean[]): Generator<GAStep, boolean[]> {
		const cnt = Array(n).fill(0);
		for (let v = 0; v < n; v += 1) if (alive[v]) for (const { from } of radj[v]) if (alive[from]) cnt[from] += 1;
		const inSet = Array(n).fill(false);
		const markIn = p === 1 ? 'visited' : 'bad';
		const q: number[] = [];
		for (let v = 0; v < n; v += 1) if (alive[v] && target[v]) ((inSet[v] = true), q.push(v), (c.mark[v] = markIn));
		const panel = (): Panel[] => [
			{ kind: 'array', title: 'cnt', values: cnt.map((x, v) => (alive[v] && !inSet[v] ? x : '·')), marks: Object.fromEntries(inSet.map((b, v) => [v, b ? markIn : undefined])) },
		];
		for (let v = 0; v < n; v += 1) if (alive[v]) c.sub[v] = lab(v, owner[v] === p ? undefined : cnt[v]);
		yield c.step('seed', { line: L.seed, args: { target: list(q), who: name(p) }, panels: panel() });
		while (q.length) {
			const v = q.shift()!;
			for (const { from: u, id } of radj[v]) {
				if (!alive[u] || inSet[u]) continue;
				const args = { u, v, who: name(p), opp: name(1 - p), c: 0 };
				if (owner[u] === p) {
					inSet[u] = true;
					q.push(u);
					c.mark[u] = markIn;
					yield c.step('own', { line: L.push, args, vars: { u, v }, nodeMarks: { [u]: 'active' }, edgeMarks: { [id]: 'active' }, panels: panel() });
				} else {
					cnt[u] -= 1;
					c.sub[u] = lab(u, cnt[u]);
					if (cnt[u] === 0) {
						inSet[u] = true;
						q.push(u);
						c.mark[u] = markIn;
						yield c.step('all', { line: L.push, args, vars: { u, v, 'cnt[u]': 0 }, nodeMarks: { [u]: 'active' }, edgeMarks: { [id]: 'active' }, panels: panel() });
					} else {
						yield c.step('dec', { line: L.add, args: { ...args, c: cnt[u] }, vars: { u, v, 'cnt[u]': cnt[u] }, edgeMarks: { [id]: 'candidate' }, panels: panel() });
					}
				}
			}
		}
		return inSet;
	}

	while (true) {
		round += 1;
		for (let v = 0; v < n; v += 1) if (alive[v]) ((c.mark[v] = undefined), (c.sub[v] = lab(v)));
		yield c.step('start', { line: L.count, args: { round }, vars: { round } });
		const A = yield* attr(
			1,
			Array.from({ length: n }, (_, v) => alive[v] && chargingOf(v)),
		);
		const inside: number[] = [];
		const rest: number[] = [];
		for (let v = 0; v < n; v += 1) if (alive[v]) (A[v] ? inside : rest).push(v);
		if (!firstAttr) firstAttr = [...inside];
		if (rest.length === 0) {
			for (let v = 0; v < n; v += 1) ((c.mark[v] = alive[v] ? 'done' : 'bad'), (c.sub[v] = lab(v)));
			const won = inside;
			yield c.step('win', {
				line: L.stop,
				args: { won: list(won), lost: list([...removed].sort((a, b) => a - b)) },
				result: { win: Array.from({ length: n }, (_, v) => (alive[v] ? 1 : 0)), rounds: round, firstAttr },
			});
			return;
		}
		for (const v of inside) c.mark[v] = 'visited';
		for (const v of rest) c.mark[v] = 'candidate';
		yield c.step('outside', { line: L.opp, args: { inside: list(inside), rest: list(rest) } });
		const restMask = Array.from({ length: n }, (_, v) => rest.includes(v));
		for (const v of inside) c.mark[v] = undefined;
		const B = yield* attr(0, restMask);
		const lost: number[] = [];
		for (let v = 0; v < n; v += 1) if (B[v]) lost.push(v);
		yield c.step('remove', { line: L.remove, args: { rest: list(rest), lost: list(lost) } });
		for (const v of lost) ((alive[v] = false), removed.push(v), (c.mark[v] = 'muted'), (c.sub[v] = lab(v)));
		for (const { id, u, v } of g.edges.map((e, id) => ({ id, ...e }))) if (!alive[u] || !alive[v]) c.edgeMark[id] = 'muted';
	}
}

/** Plain Buchi solver (same algorithm, no steps), for tests and printed numbers. */
export function buchiWin(g: GraphInput): number[] {
	let last: GAStep | undefined;
	for (const s of attractorSteps(g)) last = s;
	return (last!.state.result as { win: number[] }).win;
}

export const attractorDef: GraphAlgoDef = {
	key: 'attr',
	code: ATTR_CODE,
	messages,
	directed: true,
	weighted: false,
	example: EXAMPLE,
	positions: [
		{ x: 0.3, y: 0.15 },
		{ x: 0.06, y: 0.5 },
		{ x: 0.3, y: 0.85 },
		{ x: 0.56, y: 0.85 },
		{ x: 0.56, y: 0.15 },
		{ x: 0.8, y: 0.15 },
		{ x: 0.8, y: 0.85 },
		{ x: 0.97, y: 0.5 },
	],
	check: (g) => {
		const out = Array(g.n).fill(0);
		for (const e of g.edges) out[e.u] += 1;
		const bad = out.findIndex((d) => d === 0);
		if (bad >= 0) return { en: `Station ${bad} has no edge out; every station needs one (the train must always move).`, vi: `Ga ${bad} không có cạnh đi ra; ga nào cũng cần một cạnh (tàu luôn phải chạy).` };
		return null;
	},
	random: (rand) => {
		const n = 5 + Math.floor(rand() * 4);
		const edges: { u: number; v: number; w: number }[] = [];
		const seen = new Set<string>();
		for (let u = 0; u < n; u += 1) {
			const d = 1 + Math.floor(rand() * 2);
			for (let k = 0; k < d; k += 1) {
				const v = Math.floor(rand() * n);
				if (v === u || seen.has(`${u}-${v}`)) continue;
				seen.add(`${u}-${v}`);
				edges.push({ u, v, w: 1 });
			}
			if (!edges.some((e) => e.u === u)) {
				const v = (u + 1) % n;
				seen.add(`${u}-${v}`);
				edges.push({ u, v, w: 1 });
			}
		}
		return { n, directed: true, weighted: false, edges };
	},
	legend: [
		{ mark: 'active', label: { en: 'just added', vi: 'vừa thêm' } },
		{ mark: 'visited', label: { en: 'in Attr_A (Arezou reaches charging)', vi: 'thuộc Attr_A (Arezou tới được trạm sạc)' } },
		{ mark: 'candidate', label: { en: 'outside Attr_A / edge counted down', vi: 'ngoài Attr_A / cạnh vừa trừ bộ đếm' } },
		{ mark: 'bad', label: { en: 'Borzou wins (Attr_B)', vi: 'Borzou thắng (Attr_B)' } },
		{ mark: 'muted', label: { en: 'removed in an earlier round', vi: 'đã bỏ ở vòng trước' } },
		{ mark: 'done', label: { en: 'Arezou wins', vi: 'Arezou thắng' } },
	],
	run: (g) => attractorSteps(g),
};

/** Indices of the steps shown as static figures on the page, and the numbers the prose prints. */
export function attractorFigures() {
	const steps = [...attractorSteps(EXAMPLE)];
	const outside = steps.map((s, i) => (s.msg === 'outside' ? i : -1)).filter((i) => i >= 0);
	const remove = steps.map((s, i) => (s.msg === 'remove' ? i : -1)).filter((i) => i >= 0);
	const result = steps[steps.length - 1].state.result as { win: number[]; rounds: number; firstAttr: number[] };
	return { total: steps.length, outside, remove, ...result };
}
