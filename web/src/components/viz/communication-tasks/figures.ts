/**
 * Figures of the Communication Tasks page (EN and VI import the same functions). The worked-example frames
 * are steps of the Saveit visualizer on the statement's example, picked by message and arguments (never by a
 * typed index); communication-tasks.test.ts asserts every number the page prints.
 */
import { collect, type Lang } from '../kit/types';
import type { BitsState } from '../engines/bits/bits';
import type { GAStep } from '../engines/graph-algo/types';
import { SAMPLE, bitsUsed, bfs, packDigits, saveitDef } from './saveit';

/** The example's hubs: 0, 1, 2 (H = 3), the selector's default. */
export const SAMPLE_H = 3;

export function saveitRun(): GAStep[] {
	return collect(saveitDef.run(SAMPLE, { lastHub: SAMPLE_H - 1 }), 2000);
}

const find = (steps: GAStep[], msg: string, args: Record<string, number> = {}) =>
	steps.findIndex((s) => s.msg === msg && Object.entries(args).every(([k, v]) => s.args?.[k] === v));

/** Step indices of the worked example, in page order. */
export function frames() {
	const st = saveitRun();
	return {
		tree: find(st, 'start'),
		lastParent: find(st, 'parent', { v: 4 }),
		hub2city3: find(st, 'digit', { h: 2, v: 3 }),
		pack2: find(st, 'pack', { h: 2 }),
		readTree: find(st, 'readTree'),
		rebuild2city3: find(st, 'rebuild', { h: 2, v: 3 }),
		last: st.length - 1,
		count: st.length,
	};
}

/** Digits of each hub >= 1 on the example (d(h, v) - d(h, parent v) + 1 for v = 1..N-1) and their blocks. */
export function sampleDigits() {
	const { parent } = bfs(SAMPLE, 0);
	const out: { h: number; digits: number[]; block: number }[] = [];
	for (let h = 1; h < SAMPLE_H; h += 1) {
		const { dist } = bfs(SAMPLE, h);
		const digits = [];
		for (let v = 1; v < SAMPLE.n; v += 1) digits.push(dist[v] - dist[parent[v]] + 1);
		out.push({ h, digits, block: packDigits(digits)[0] });
	}
	return out;
}

/** The packing figure: each hub's five digits (one padded) as one number, drawn as its 8 bits. */
export function packingFigure(lang: Lang): BitsState {
	const T = { en: 'digits', vi: 'chữ số' }[lang];
	return {
		width: 8,
		weights: true,
		rows: sampleDigits().map(({ h, digits, block }) => ({
			label: `hub ${h}: ${T} ${digits.join('')}0`,
			value: block,
			note: `= ${block}`,
			result: true,
		})),
	};
}

const TEXT = {
	en: {
		caption:
			'Two processes, one channel. encode() sees the graph, decode() sees only N, H and the bits; nothing else crosses, not even a global variable. On the statement’s example (N = 5, H = 3) the message is 4 parent fields of 10 bits and one 8-bit block per hub 1 and 2.',
		encTitle: 'encode(N, H, P, A, B)',
		encWho: 'run 1, or process 1',
		encSees: ['N, H and the P edges', 'can run BFS from every hub'],
		encLost: 'its memory is gone when it returns',
		pipe: 'bits only: encode_bit(b) → decode_bit()',
		decTitle: 'decode(N, H)',
		decWho: 'run 2, or process 2',
		decSees: ['N and H', 'the bits, in the order sent'],
		decOut: 'must call hops(h, c, d) for every hub h and city c',
		layoutTitle: 'Layout of the message',
		tree: 'parent[1..N−1]',
		treeBits: (n: number) => `${n - 1} × 10 bits`,
		hub: (h: number) => `hub ${h}: digits`,
		hubBits: (n: number) => `${Math.ceil((n - 1) / 5)} × 8 bits`,
		total: (n: number, h: number) => `Total on the example: ${bitsUsed(n, h)} bits; at N = 1000, H = 36: ${bitsUsed(1000, 36)} bits (budget 70 000).`,
	},
	vi: {
		caption:
			'Hai tiến trình, một kênh. encode() thấy đồ thị, decode() chỉ thấy N, H và các bit; không gì khác đi qua, kể cả biến toàn cục. Trên ví dụ của đề (N = 5, H = 3), thông điệp gồm 4 trường cha 10 bit và mỗi hub 1, 2 một khối 8 bit.',
		encTitle: 'encode(N, H, P, A, B)',
		encWho: 'lần chạy 1, hay tiến trình 1',
		encSees: ['N, H và P cạnh', 'chạy được BFS từ mọi hub'],
		encLost: 'bộ nhớ của nó mất khi hàm trả về',
		pipe: 'chỉ các bit: encode_bit(b) → decode_bit()',
		decTitle: 'decode(N, H)',
		decWho: 'lần chạy 2, hay tiến trình 2',
		decSees: ['N và H', 'các bit, theo đúng thứ tự gửi'],
		decOut: 'phải gọi hops(h, c, d) cho mọi hub h và thành phố c',
		layoutTitle: 'Bố cục của thông điệp',
		tree: 'parent[1..N−1]',
		treeBits: (n: number) => `${n - 1} × 10 bit`,
		hub: (h: number) => `hub ${h}: chữ số`,
		hubBits: (n: number) => `${Math.ceil((n - 1) / 5)} × 8 bit`,
		total: (n: number, h: number) => `Tổng trên ví dụ: ${bitsUsed(n, h)} bit; với N = 1000, H = 36: ${bitsUsed(1000, 36)} bit (giới hạn 70 000).`,
	},
};

export function channelFigure(lang: Lang) {
	const t = TEXT[lang];
	const n = SAMPLE.n;
	const segments = [{ kind: 'tree', label: t.tree, bits: t.treeBits(n) }];
	for (let h = 1; h < SAMPLE_H; h += 1) segments.push({ kind: 'hub', label: t.hub(h), bits: t.hubBits(n) });
	return {
		caption: t.caption,
		enc: { title: t.encTitle, who: t.encWho, sees: t.encSees, lost: t.encLost },
		pipe: t.pipe,
		dec: { title: t.decTitle, who: t.decWho, sees: t.decSees, out: t.decOut },
		layoutTitle: t.layoutTitle,
		segments,
		total: t.total(n, SAMPLE_H),
	};
}

/** Bits of the four schemes in the "How Far It Scales" table, at N = 1000, H = 36. */
export function schemeBits(n = 1000, h = 36) {
	return {
		matrix: (n * (n - 1)) / 2,
		raw: h * n * 10,
		twoBits: 10 * (n - 1) + (h - 1) * (n - 1) * 2,
		twoBitsAllHubs: 10 * (n - 1) + h * (n - 1) * 2,
		base3: bitsUsed(n, h),
		perHubBound: (n - 1) * Math.log2(3),
	};
}
