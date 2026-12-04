/**
 * Model and visualizer steps of the Online Algorithms page (dp-table engine): the three paging rules of
 * templates/advanced/paging.cpp (belady_faults, lru_faults, fifo_faults) run request by request.
 * Rows of the table are the requests t = 1..n (the cache AFTER request t); columns are the request, the k cache
 * slots (a loaded page takes the evicted page's slot, so a page never moves) and the evicted page.
 * Tie rule of the template: Belady keeps (next use, page) in a std::set and evicts its largest element, so among
 * pages that are never requested again the one with the largest id goes first.
 */
import type { Lang, Messages, Step } from '../kit/types';
import type { Mark } from '../kit/marks';
import template from '../../../../../templates/advanced/paging.cpp?raw';
import { extractBlock, lineFinder } from '../kit/stepper/code';
import type { DpTableState } from '../engines/dp-table/dp-table';

export type Policy = 'belady' | 'lru' | 'fifo';
export const POLICIES: Policy[] = ['belady', 'lru', 'fifo'];

/** The page's worked example (also Belady's FIFO-anomaly sequence). */
export const EXAMPLE = { req: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], k: 3 };

export const CODE: Record<Policy, string> = {
	belady: extractBlock(template, 'long long belady_faults'),
	lru: extractBlock(template, 'long long lru_faults'),
	fifo: extractBlock(template, 'long long fifo_faults'),
};

/** Lines of each policy's code panel: hit, fault with a free slot, eviction. */
const NEEDLES: Record<Policy, { hit: string; load: string; evict: string; done: string }> = {
	belady: { hit: 'cache.erase({it->second, p});', load: '++faults;', evict: 'auto far = prev(cache.end());', done: 'return faults;' },
	lru: { hit: 'order.erase(it->second);', load: '++faults;', evict: 'pos.erase(order.back());', done: 'return faults;' },
	fifo: { hit: 'if (in.count(p)) continue;', load: '++faults;', evict: 'in.erase(loaded.front());', done: 'return faults;' },
};

export interface PagingRow {
	page: number;
	hit: boolean;
	/** Cache slots after the request (null = empty slot). */
	slots: (number | null)[];
	/** Slot that holds the requested page. */
	slot: number;
	evicted: number | null;
	/** Per page in the cache before an eviction: its next use (Belady), last use (LRU) or load time (FIFO), 1-based; Infinity = never again. */
	keys: Map<number, number> | null;
}

/** nxt[i] (0-based i) = next index j > i with the same page, or n. */
export function nextUses(req: number[]): number[] {
	const n = req.length;
	const nxt = Array(n).fill(n);
	const later = new Map<number, number>();
	for (let i = n - 1; i >= 0; i--) {
		nxt[i] = later.get(req[i]) ?? n;
		later.set(req[i], i);
	}
	return nxt;
}

export function simulate(req: number[], k: number, policy: Policy): { faults: number; rows: PagingRow[] } {
	const n = req.length;
	const nxt = nextUses(req);
	const slots: (number | null)[] = Array(k).fill(null);
	const nextUse = new Map<number, number>(); // Belady: page -> next use (0-based, n = never)
	const lastUse = new Map<number, number>(); // LRU
	const loadedAt = new Map<number, number>(); // FIFO
	let faults = 0;
	const rows: PagingRow[] = [];
	for (let i = 0; i < n; i++) {
		const p = req[i];
		let at = slots.indexOf(p);
		const hit = at >= 0;
		let evicted: number | null = null;
		let keys: Map<number, number> | null = null;
		if (!hit) {
			faults++;
			at = slots.indexOf(null);
			if (at < 0) {
				const cached = slots as number[];
				const key = (q: number) => (policy === 'belady' ? nextUse.get(q)! : policy === 'lru' ? lastUse.get(q)! : loadedAt.get(q)!);
				keys = new Map(cached.map((q) => [q, policy === 'belady' && key(q) === n ? Infinity : key(q) + 1]));
				let victim = cached[0];
				for (const q of cached) {
					if (policy === 'belady') {
						// largest (next use, page) pair, as std::set::rbegin in the template
						if (key(q) > key(victim) || (key(q) === key(victim) && q > victim)) victim = q;
					} else if (key(q) < key(victim)) victim = q;
				}
				at = slots.indexOf(victim);
				evicted = victim;
				nextUse.delete(victim);
				lastUse.delete(victim);
				loadedAt.delete(victim);
			}
			slots[at] = p;
			loadedAt.set(p, i);
		}
		nextUse.set(p, nxt[i]);
		lastUse.set(p, i);
		rows.push({ page: p, hit, slots: [...slots], slot: at, evicted, keys });
	}
	return { faults, rows };
}

const NAME: Record<Lang, Record<Policy, string>> = {
	en: { belady: 'Belady', lru: 'LRU', fifo: 'FIFO' },
	vi: { belady: 'Belady', lru: 'LRU', fifo: 'FIFO' },
};

export const messages: Messages = {
	en: {
		initBelady: 'Belady (offline): k = {k} slots, {n} requests, the cache starts empty. On a fault with a full cache, evict the page whose NEXT request is furthest away.',
		initLru: 'LRU (online): k = {k} slots, {n} requests, the cache starts empty. On a fault with a full cache, evict the page whose LAST request is the oldest.',
		initFifo: 'FIFO (online): k = {k} slots, {n} requests, the cache starts empty. On a fault with a full cache, evict the page that was LOADED first; hits do not refresh it.',
		hitBelady: 't = {t}: page {p} is in the cache: a hit. Only its next request changes (now {nx}).',
		hitLru: 't = {t}: page {p} is in the cache: a hit. It becomes the most recently used page.',
		hitFifo: 't = {t}: page {p} is in the cache: a hit. FIFO changes nothing (its load time stays).',
		load: 't = {t}: page {p} is missing: fault number {f}. A slot is still empty, so nothing is evicted.',
		evictBelady: 't = {t}: page {p} is missing: fault number {f}. Next requests in the cache: {list}. Evict {v}, the furthest in the future.',
		evictLru: 't = {t}: page {p} is missing: fault number {f}. Last requests in the cache: {list}. Evict {v}, the least recently used.',
		evictFifo: 't = {t}: page {p} is missing: fault number {f}. Load times in the cache: {list}. Evict {v}, the oldest load.',
		done: '{name}: {f} faults on {n} requests with k = {k}.',
	},
	vi: {
		initBelady: 'Belady (offline): k = {k} ô, {n} yêu cầu, bộ nhớ đệm ban đầu rỗng. Khi lỗi trang mà bộ nhớ đệm đã đầy, loại trang có lần yêu cầu TIẾP THEO xa nhất.',
		initLru: 'LRU (online): k = {k} ô, {n} yêu cầu, bộ nhớ đệm ban đầu rỗng. Khi lỗi trang mà bộ nhớ đệm đã đầy, loại trang có lần yêu cầu GẦN NHẤT đã cũ nhất.',
		initFifo: 'FIFO (online): k = {k} ô, {n} yêu cầu, bộ nhớ đệm ban đầu rỗng. Khi lỗi trang mà bộ nhớ đệm đã đầy, loại trang được NẠP sớm nhất; một lần trúng không làm mới nó.',
		hitBelady: 't = {t}: trang {p} có trong bộ nhớ đệm: trúng. Chỉ lần yêu cầu tiếp theo của nó thay đổi (giờ là {nx}).',
		hitLru: 't = {t}: trang {p} có trong bộ nhớ đệm: trúng. Nó trở thành trang được dùng gần đây nhất.',
		hitFifo: 't = {t}: trang {p} có trong bộ nhớ đệm: trúng. FIFO không đổi gì (thời điểm nạp giữ nguyên).',
		load: 't = {t}: thiếu trang {p}: lỗi trang thứ {f}. Vẫn còn ô trống nên không phải loại trang nào.',
		evictBelady: 't = {t}: thiếu trang {p}: lỗi trang thứ {f}. Lần yêu cầu tiếp theo của các trang trong bộ nhớ đệm: {list}. Loại {v}, trang xa nhất trong tương lai.',
		evictLru: 't = {t}: thiếu trang {p}: lỗi trang thứ {f}. Lần yêu cầu gần nhất của các trang trong bộ nhớ đệm: {list}. Loại {v}, trang lâu nhất chưa được dùng.',
		evictFifo: 't = {t}: thiếu trang {p}: lỗi trang thứ {f}. Thời điểm nạp của các trang trong bộ nhớ đệm: {list}. Loại {v}, trang nạp sớm nhất.',
		done: '{name}: {f} lỗi trang trên {n} yêu cầu với k = {k}.',
	},
};

const NEVER: Record<Lang, string> = { en: 'never', vi: 'không bao giờ' };

export function header(k: number, lang: Lang): string[] {
	return [lang === 'en' ? 'req' : 'y/c', ...Array.from({ length: k }, (_, j) => `${j + 1}`), lang === 'en' ? 'out' : 'loại'];
}

export function* pagingSteps(req: number[], k: number, policy: Policy, lang: Lang): Generator<Step<DpTableState>> {
	const code = CODE[policy];
	const line = lineFinder(code);
	const nd = NEEDLES[policy];
	const n = req.length;
	const { rows } = simulate(req, k, policy);
	const nxt = nextUses(req);
	const cells: (string | number | null)[][] = Array.from({ length: n }, () => Array<string | number | null>(k + 2).fill(null));
	const rowHeaders = req.map((_, i) => `t=${i + 1}`);
	const colHeaders = header(k, lang);
	const base = (): DpTableState => ({ cells: cells.map((r) => [...r]), rowHeaders, colHeaders, corner: '' });
	const initMsg = policy === 'belady' ? 'initBelady' : policy === 'lru' ? 'initLru' : 'initFifo';
	yield { state: base(), msg: initMsg, vars: { k, faults: 0 }, args: { k, n } };
	let f = 0;
	for (let i = 0; i < n; i++) {
		const r = rows[i];
		cells[i][0] = r.page;
		r.slots.forEach((q, j) => (cells[i][j + 1] = q === null ? '' : q));
		cells[i][k + 1] = r.evicted ?? '';
		const marks: Record<string, Mark> = {};
		marks[`${i},0`] = r.hit ? 'done' : 'bad';
		if (r.hit) marks[`${i},${r.slot + 1}`] = 'done';
		if (r.evicted !== null) marks[`${i},${k + 1}`] = 'muted';
		const st: DpTableState = { ...base(), active: r.hit ? null : [i, r.slot + 1], marks };
		if (!r.hit) f++;
		const vars = { t: i + 1, page: r.page, faults: f };
		if (r.hit) {
			const nx = nxt[i] === n ? NEVER[lang] : `t=${nxt[i] + 1}`;
			const msg = policy === 'belady' ? 'hitBelady' : policy === 'lru' ? 'hitLru' : 'hitFifo';
			yield { state: st, line: line(nd.hit), msg, vars, args: { t: i + 1, p: r.page, nx } };
		} else if (r.evicted === null) {
			yield { state: st, line: line(nd.load), msg: 'load', vars, args: { t: i + 1, p: r.page, f } };
		} else {
			const list = [...r.keys!.entries()].map(([q, v]) => `${q} → ${v === Infinity ? NEVER[lang] : `t=${v}`}`).join(', ');
			const msg = policy === 'belady' ? 'evictBelady' : policy === 'lru' ? 'evictLru' : 'evictFifo';
			yield { state: st, line: line(nd.evict), msg, vars, args: { t: i + 1, p: r.page, f, list, v: r.evicted } };
		}
	}
	yield { state: base(), line: line(nd.done), msg: 'done', vars: { k, faults: f }, args: { name: NAME[lang][policy], f, n, k } };
}

/** Parse "k; p1 p2 ..." (1 <= k <= 4, 1..12 requests, page ids 1..9). */
export function parsePaging(s: string): { req: number[]; k: number } | null {
	const parts = s.split(';');
	if (parts.length !== 2) return null;
	const k = Number(parts[0].trim());
	const req = parts[1].trim().split(/[\s,]+/).filter(Boolean).map(Number);
	if (!Number.isInteger(k) || k < 1 || k > 4) return null;
	if (req.length < 1 || req.length > 12 || !req.every((x) => Number.isInteger(x) && x >= 1 && x <= 9)) return null;
	return { req, k };
}
