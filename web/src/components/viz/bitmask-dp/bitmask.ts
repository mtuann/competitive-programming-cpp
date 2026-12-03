/**
 * Bitmask DP: the model behind every figure and the visualizer of the page. The generator mirrors
 * hamiltonian_paths of templates/dp/bitmask-subset-iterate.cpp line by line (start s = 0, i.e. city 1):
 * one step per pushed transition dp[mask][v] -> dp[mask | 1 << u][u], one per flight that is skipped
 * because its city is already in the mask, then the final table with the answer dp[full][n - 1].
 * Rows of the drawn table = masks that contain bit 0 (the others are never reached), columns = last v.
 * Plus the plain numbers the text prints (limits, brute force, the counterexample).
 */
import template from '../../../../../templates/dp/bitmask-subset-iterate.cpp?raw';
import type { Mark } from '../kit/marks';
import type { Lang, Messages, Step } from '../kit/types';
import { extractBlock, lineTable } from '../kit/stepper/code';
import type { Cell, DpTableState } from '../engines/dp-table/dp-table';

export const CODE = extractBlock(template, 'vector<vector<int>> hamiltonian_paths');
export const L = lineTable(CODE, {
	start: 'dp[1 << s][s] = 1;',
	need: 'if (!(mask >> v & 1) || dp[mask][v] == 0) continue;',
	skip: 'if ((mask >> u & 1) || cnt[v][u] == 0) continue;',
	push: 'dp[nmask][u] = (dp[nmask][u]',
	ret: 'return dp;',
});

export const MOD = 1_000_000_007;

/** A flight list: cities 1..n, directed flights a -> b (repeats allowed). */
export interface Flights {
	n: number;
	edges: [number, number][];
}

/** The page's example: 1->2 twice, 1->3, 2->3, 3->2, 2->4, 3->4, 1->4, 4->3. */
export const EXAMPLE: Flights = {
	n: 4,
	edges: [
		[1, 2],
		[1, 2],
		[1, 3],
		[2, 3],
		[3, 2],
		[2, 4],
		[3, 4],
		[1, 4],
		[4, 3],
	],
};
/** CSES 1690 sample. */
export const SAMPLE: Flights = {
	n: 4,
	edges: [
		[1, 2],
		[1, 2],
		[2, 3],
		[3, 4],
		[1, 3],
		[1, 4],
	],
};

/** Counterexample input: flights 1 -> 2 and 1 -> 3 only; no route 1 -> 3 through city 2 exists. */
export const CE: Flights = { n: 3, edges: [[1, 2], [1, 3]] };

/** cnt[u][v] with 0-based items (city x is item x - 1), exactly like the solution's `--a, --b`. */
export function counts({ n, edges }: Flights): number[][] {
	const cnt = Array.from({ length: n }, () => Array<number>(n).fill(0));
	for (const [a, b] of edges) cnt[a - 1][b - 1]++;
	return cnt;
}

export const bin = (mask: number, n: number) => mask.toString(2).padStart(n, '0');

/** The plain DP of the template (start city 1 = item 0); dp[mask][v]. */
export function hamiltonian(f: Flights): number[][] {
	const cnt = counts(f);
	const n = f.n;
	const dp = Array.from({ length: 1 << n }, () => Array<number>(n).fill(0));
	dp[1][0] = 1;
	for (let mask = 0; mask < 1 << n; mask++)
		for (let v = 0; v < n; v++) {
			if (!((mask >> v) & 1) || dp[mask][v] === 0) continue;
			for (let u = 0; u < n; u++) {
				if ((mask >> u) & 1 || cnt[v][u] === 0) continue;
				const nm = mask | (1 << u);
				dp[nm][u] = Number((BigInt(dp[nm][u]) + BigInt(dp[mask][v]) * BigInt(cnt[v][u])) % BigInt(MOD));
			}
		}
	return dp;
}

/** Brute force: every order of cities 2..n-1 between 1 and n (n! / 2-ish work; small n only). */
export function brute(f: Flights): number {
	const cnt = counts(f);
	const n = f.n;
	const mid = Array.from({ length: n - 2 }, (_, i) => i + 1);
	let total = 0;
	const go = (prev: number, left: number[], ways: number) => {
		if (!ways) return;
		if (!left.length) {
			total += ways * cnt[prev][n - 1];
			return;
		}
		left.forEach((v, i) => go(v, [...left.slice(0, i), ...left.slice(i + 1)], ways * cnt[prev][v]));
	};
	go(0, mid, 1);
	return total;
}

/** All orders of n cities (the number of routes a brute force over permutations would try). */
export const factorial = (n: number): bigint => (n <= 1 ? 1n : BigInt(n) * factorial(n - 1));

/**
 * Counterexample "drop last": g[mask] = number of ways to reach mask, extending from ANY city of the
 * mask by any flight (the state cannot tell where the route ends). Returns g[full], which counts
 * things that are not routes.
 */
export function dropLast(f: Flights): number {
	const cnt = counts(f);
	const n = f.n;
	const g = Array<number>(1 << n).fill(0);
	g[1] = 1;
	for (let mask = 1; mask < 1 << n; mask++) {
		if (!g[mask]) continue;
		for (let v = 0; v < n; v++)
			if ((mask >> v) & 1)
				for (let u = 0; u < n; u++) if (!((mask >> u) & 1) && cnt[v][u]) g[mask | (1 << u)] += g[mask] * cnt[v][u];
	}
	return g[(1 << n) - 1];
}

/** Limits of the motivating problem (n = 20), every number the "How Far It Scales" section prints. */
export function limits(n = 20) {
	const states = 2 ** n * n;
	return {
		states,
		transitions: states * n,
		intBytes: states * 4,
		llBytes: states * 8,
		halfIntBytes: 2 ** (n - 1) * n * 4,
		orders: factorial(n - 2),
	};
}

/* ------------------------------------------------------------------ steps for the dp-table engine */

export const messages: Messages = {
	en: {
		start: 'Only city 1 is visited and the route stands on it: dp[{m}][0] = 1. Masks without bit 0 never get a route from city 1, so their rows are not drawn (they stay 0).',
		push: 'dp[{m}][{v}] = {w} routes end at city {cv}. {c} flight(s) {cv} → {cu}, and city {cu} is not in {m}: dp[{nm}][{u}] += {w} × {c}, now {val}.',
		skip: 'dp[{m}][{v}] = {w}: there is a flight {cv} → {cu}, but city {cu} is already in {m} (bit {u} is 1). Visiting it again is not allowed: skipped.',
		done: 'Every mask is done. Routes from city 1 to city {cn} through all cities: dp[{full}][{last}] = {ans}. The other cells of the last row are routes that end elsewhere ({other}): not answers.',
	},
	vi: {
		start: 'Mới thăm thành phố 1 và đang đứng ở đó: dp[{m}][0] = 1. Các mask không chứa bit 0 không bao giờ có hành trình từ thành phố 1, nên hàng của chúng không được vẽ (luôn bằng 0).',
		push: 'dp[{m}][{v}] = {w} hành trình kết thúc ở thành phố {cv}. Có {c} chuyến bay {cv} → {cu}, và thành phố {cu} chưa có trong {m}: dp[{nm}][{u}] += {w} × {c}, thành {val}.',
		skip: 'dp[{m}][{v}] = {w}: có chuyến bay {cv} → {cu}, nhưng thành phố {cu} đã có trong {m} (bit {u} bằng 1). Không được thăm lại: bỏ qua.',
		done: 'Đã xét xong mọi mask. Số hành trình từ thành phố 1 đến thành phố {cn} đi qua mọi thành phố: dp[{full}][{last}] = {ans}. Các ô khác của hàng cuối là hành trình kết thúc ở nơi khác ({other}): không phải đáp án.',
	},
};

/** Masks drawn as rows: those containing bit 0, in increasing order (the order the loop visits them). */
export const rowMasks = (n: number) => Array.from({ length: 1 << (n - 1) }, (_, i) => 2 * i + 1);

export function* hamiltonSteps(f: Flights): Generator<Step<DpTableState>> {
	const n = f.n;
	const cnt = counts(f);
	const rows = rowMasks(n);
	const rowOf = (mask: number) => rows.indexOf(mask);
	const dp = Array.from({ length: 1 << n }, () => Array<number>(n).fill(0));
	const muted: Cell[] = [];
	rows.forEach((mask, r) => {
		for (let v = 0; v < n; v++) if (!((mask >> v) & 1)) muted.push([r, v]);
	});
	const cells = () => rows.map((mask) => dp[mask].map((x, v) => ((mask >> v) & 1 ? x : '·')));
	const base = () => ({
		cells: cells(),
		rowHeaders: rows.map((m) => bin(m, n)),
		colHeaders: Array.from({ length: n }, (_, v) => v),
		corner: 'mask \\ v',
		muted,
	});
	dp[1][0] = 1;
	yield { state: { ...base(), active: [0, 0] }, line: L.start, msg: 'start', vars: { mask: bin(1, n), 'dp[1][0]': 1 }, args: { m: bin(1, n) } };
	for (const mask of rows) {
		for (let v = 0; v < n; v++) {
			if (!((mask >> v) & 1) || dp[mask][v] === 0) continue;
			for (let u = 0; u < n; u++) {
				if (!cnt[v][u]) continue;
				const common = { m: bin(mask, n), v, u, w: dp[mask][v], cv: v + 1, cu: u + 1, c: cnt[v][u] };
				if ((mask >> u) & 1) {
					yield {
						state: { ...base(), marks: { [`${rowOf(mask)},${v}`]: 'visited' }, bad: [[rowOf(mask), u]] },
						line: L.skip,
						msg: 'skip',
						vars: { mask: bin(mask, n), v, u },
						args: common,
					};
					continue;
				}
				const nm = mask | (1 << u);
				dp[nm][u] = Number((BigInt(dp[nm][u]) + BigInt(dp[mask][v]) * BigInt(cnt[v][u])) % BigInt(MOD));
				yield {
					state: { ...base(), active: [rowOf(nm), u], reads: [{ at: [rowOf(mask), v], label: `×${cnt[v][u]}` }] },
					line: L.push,
					msg: 'push',
					vars: { mask: bin(mask, n), v, u, nmask: bin(nm, n), [`dp[nmask][u]`]: dp[nm][u] },
					args: { ...common, nm: bin(nm, n), val: dp[nm][u] },
				};
			}
		}
	}
	const full = (1 << n) - 1;
	const lastRow = rows.length - 1;
	const other = Array.from({ length: n - 1 }, (_, v) => `dp[${bin(full, n)}][${v}] = ${dp[full][v]}`).join(', ');
	yield {
		state: { ...base(), path: [[lastRow, n - 1]] },
		line: L.ret,
		msg: 'done',
		vars: { answer: dp[full][n - 1] },
		args: { full: bin(full, n), last: n - 1, cn: n, ans: dp[full][n - 1], other },
	};
}

export function legend(lang: Lang): { mark: Mark; label: string }[] {
	const t = {
		en: ['dp[nmask][u], being added to', 'dp[mask][v], the route it extends', 'city already in the mask', 'v not in the mask: impossible', 'the answer'],
		vi: ['dp[nmask][u], đang được cộng vào', 'dp[mask][v], hành trình được nối dài', 'thành phố đã có trong mask', 'v không thuộc mask: không thể', 'đáp án'],
	}[lang];
	return (['active', 'visited', 'bad', 'muted', 'done'] as Mark[]).map((mark, i) => ({ mark, label: t[i] }));
}

/** Parse "n" and flights like "1-2 1-2 2-3" (also "1>2" or "1 2"); n 2..4, 1..16 flights. */
export function parseFlights(nText: string, text: string): Flights | null {
	const n = Number(nText.trim());
	if (!Number.isInteger(n) || n < 2 || n > 4) return null;
	const nums = text.trim().split(/[^0-9]+/).filter(Boolean).map(Number);
	if (nums.length < 2 || nums.length % 2 || nums.length > 32) return null;
	const edges: [number, number][] = [];
	for (let i = 0; i < nums.length; i += 2) {
		const [a, b] = [nums[i], nums[i + 1]];
		if (a < 1 || a > n || b < 1 || b > n) return null;
		edges.push([a, b]);
	}
	return { n, edges };
}

export const showFlights = (f: Flights) => f.edges.map(([a, b]) => `${a}-${b}`).join(' ');
