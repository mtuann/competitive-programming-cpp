import { describe, expect, it } from 'vitest';
import { missingMessages } from '../kit/stepper/code';
import { seeded, randInt } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import type { GraphInput } from '../engines/graph-algo/types';
import { SAMPLE, SAVEIT_CODE, bfs, bitsUsed, decodeSaveit, encodeSaveit, messages, packDigits, saveitDef, saveitLines, treeOrder, unpackDigits } from './saveit';
import { SAMPLE_H, channelFigure, frames, packingFigure, sampleDigits, saveitRun, schemeBits } from './figures';

function randomConnected(rnd: () => number, n: number, extra: number): GraphInput {
	const key = new Set<string>();
	const edges: { u: number; v: number; w: number }[] = [];
	for (let v = 1; v < n; v += 1) {
		const u = randInt(rnd, 0, v - 1);
		key.add(`${u},${v}`);
		edges.push({ u, v, w: 1 });
	}
	for (let k = 0; k < extra; k += 1) {
		let a = randInt(rnd, 0, n - 1);
		let b = randInt(rnd, 0, n - 1);
		if (a === b) continue;
		if (a > b) [a, b] = [b, a];
		if (key.has(`${a},${b}`)) continue;
		key.add(`${a},${b}`);
		edges.push({ u: a, v: b, w: 1 });
	}
	// shuffle labels so that city 0 is not always the tree root of the generator
	const lab = Array.from({ length: n }, (_, i) => i);
	for (let i = n - 1; i > 0; i -= 1) {
		const j = randInt(rnd, 0, i);
		[lab[i], lab[j]] = [lab[j], lab[i]];
	}
	return { n, directed: false, weighted: false, edges: edges.map((e) => ({ u: lab[e.u], v: lab[e.v], w: 1 })) };
}

const bfsTable = (g: GraphInput, h: number) => Array.from({ length: h }, (_, s) => bfs(g, s).dist);

describe('saveit encoder and decoder', () => {
	it('decode(encode(graph)) = BFS from every hub, with the bit count of the formula', () => {
		const rnd = seeded(7);
		for (let k = 0; k < 400; k += 1) {
			const n = randInt(rnd, 1, 40);
			const g = randomConnected(rnd, n, randInt(rnd, 0, 2 * n));
			const h = randInt(rnd, 1, Math.min(n, 6));
			const bits = encodeSaveit(g, h);
			expect(bits.length).toBe(bitsUsed(n, h));
			expect(decodeSaveit(n, h, bits)).toEqual(bfsTable(g, h));
		}
	});

	it('digits pack and unpack, five per block below 243', () => {
		const rnd = seeded(3);
		for (let k = 0; k < 300; k += 1) {
			const d = Array.from({ length: randInt(rnd, 0, 23) }, () => randInt(rnd, 0, 2));
			const blocks = packDigits(d);
			expect(blocks.length).toBe(Math.ceil(d.length / 5));
			blocks.forEach((b) => expect(b).toBeLessThan(243));
			expect(unpackDigits(blocks, d.length)).toEqual(d);
		}
		expect(3 ** 5).toBe(243);
		expect(3 ** 6).toBeGreaterThan(2 ** 9);
	});

	it('treeOrder puts every parent before its children', () => {
		const rnd = seeded(11);
		for (let k = 0; k < 100; k += 1) {
			const n = randInt(rnd, 1, 30);
			const { parent } = bfs(randomConnected(rnd, n, n), 0);
			const order = treeOrder(parent);
			expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
			const pos = new Map(order.map((v, i) => [v, i]));
			for (let v = 1; v < n; v += 1) expect(pos.get(parent[v])!).toBeLessThan(pos.get(v)!);
		}
	});
});

describe('saveit visualizer', () => {
	it('code panel is the solution and every needle is found', () => {
		expect(SAVEIT_CODE.split('\n')[0]).toBe('void encode(int N, int H, int P, int A[], int B[]) {');
		for (const [k, line] of Object.entries(saveitLines)) expect(line, k).toBeGreaterThan(0);
	});

	it('messages exist in both languages; the example has 8..80 steps and ends with the BFS table', () => {
		const st = saveitRun();
		expect(missingMessages(st, messages)).toEqual([]);
		expect(st.length).toBeGreaterThanOrEqual(8);
		expect(st.length).toBeLessThanOrEqual(80);
		expect(st.at(-1)!.state.result).toEqual({ table: bfsTable(SAMPLE, SAMPLE_H), bits: 56 });
	});

	it('random graphs: the run ends with the BFS table', () => {
		const rnd = seeded(5);
		for (let k = 0; k < 100; k += 1) {
			const n = randInt(rnd, 1, 10);
			const g = randomConnected(rnd, n, randInt(rnd, 0, 6));
			const last = randInt(rnd, 0, n - 1);
			const st = collect(saveitDef.run(g, { lastHub: last }), 5000);
			expect(missingMessages(st, messages)).toEqual([]);
			expect((st.at(-1)!.state.result as { table: number[][] }).table).toEqual(bfsTable(g, last + 1));
		}
	});

	it('rejects a disconnected graph', () => {
		expect(saveitDef.check!({ n: 3, directed: false, weighted: false, edges: [{ u: 0, v: 1, w: 1 }] })).not.toBeNull();
		expect(saveitDef.check!(SAMPLE)).toBeNull();
	});
});

describe('numbers printed on the page', () => {
	it('the statement example', () => {
		expect(bfsTable(SAMPLE, 3)).toEqual([
			[0, 1, 1, 1, 1],
			[1, 0, 1, 1, 1],
			[1, 1, 0, 2, 2],
		]);
		expect(bfs(SAMPLE, 0).parent).toEqual([-1, 0, 0, 0, 0]);
		expect(sampleDigits()).toEqual([
			{ h: 1, digits: [0, 1, 1, 1], block: 39 },
			{ h: 2, digits: [1, 0, 2, 2], block: 105 },
		]);
		expect(bitsUsed(5, 3)).toBe(56);
		expect(encodeSaveit(SAMPLE, 3)).toBe('0000000000'.repeat(4) + '00100111' + '01101001');
		expect(packingFigure('en').rows.map((r) => r.label)).toEqual(['hub 1: digits 01110', 'hub 2: digits 10220']);
	});

	it('the worked-example frames', () => {
		const f = frames();
		const st = saveitRun();
		expect(f.count).toBe(32);
		for (const k of ['tree', 'lastParent', 'hub2city3', 'pack2', 'readTree', 'rebuild2city3'] as const) expect(f[k], k).toBeGreaterThanOrEqual(0);
		expect(f.tree).toBeLessThan(f.lastParent);
		expect(f.lastParent).toBeLessThan(f.hub2city3);
		expect(f.hub2city3).toBeLessThan(f.pack2);
		expect(f.pack2).toBeLessThan(f.readTree);
		expect(f.readTree).toBeLessThan(f.rebuild2city3);
		expect(st[f.hub2city3].args).toMatchObject({ h: 2, v: 3, p: 0, a: 2, b: 1, diff: '+1', t: 2 });
		expect(st[f.pack2].args).toMatchObject({ x: 105, digits: '10220', bits: '01101001' });
		expect(st[f.rebuild2city3].args).toMatchObject({ h: 2, v: 3, p: 0, t: 2, d: 2 });
		const anchor2 = st.find((s) => s.msg === 'anchor' && s.args?.h === 2)!;
		expect(anchor2.args).toMatchObject({ d0: 1 });
		expect(st.find((s) => s.msg === 'sent')!.args).toMatchObject({ total: 56 });
		expect(st.at(-1)!.args).toMatchObject({ calls: 15 });
	});

	it('the scheme table at N = 1000, H = 36', () => {
		const s = schemeBits();
		expect(s.matrix).toBe(499500);
		expect(s.raw).toBe(360000);
		expect(s.twoBits).toBe(79920);
		expect(s.twoBitsAllHubs).toBe(81918);
		expect(s.base3).toBe(65990);
		expect(Math.round(s.perHubBound * 10) / 10).toBe(1583.4);
		expect(9990 + 35 * 1600).toBe(65990);
		expect(Math.round(9990 + 35 * s.perHubBound)).toBe(65408);
		expect(channelFigure('en').total).toContain('56 bits');
		expect(channelFigure('vi').total).toContain('65990');
	});
	it('guided exercise and check-yourself numbers', () => {
		const path = (pairs: number[][], n: number): GraphInput => ({ n, directed: false, weighted: false, edges: pairs.map(([u, v]) => ({ u, v, w: 1 })) });
		expect(bitsUsed(5, 5)).toBe(72);
		const p = path([[0, 1], [1, 2], [2, 3], [3, 4]], 5);
		const bits = encodeSaveit(p, 3);
		expect(bits.slice(40, 48)).toBe((78).toString(2).padStart(8, '0'));
		expect(bits.slice(48, 56)).toBe((24).toString(2).padStart(8, '0'));
		expect(bfs(p, 1).dist).toEqual([1, 0, 1, 2, 3]);
		expect(bfs(p, 2).dist).toEqual([2, 1, 0, 1, 2]);
		const q = path([[0, 2], [2, 3], [3, 4], [4, 1]], 5);
		expect(encodeSaveit(q, 2).slice(40)).toBe('00000000');
		expect(treeOrder(bfs(path([[0, 2], [2, 1]], 3), 0).parent)).toEqual([0, 2, 1]);
		expect(11 * 1999 + 35 * 8 * Math.ceil(1999 / 5)).toBe(133989);
		expect(Math.round(((70000 - 9990) / 35) * 10) / 10).toBe(1714.6);
		expect(28 ^ 99).toBe(127);
	});
});
