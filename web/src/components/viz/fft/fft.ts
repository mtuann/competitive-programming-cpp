import type { Messages, Step } from '../kit/types';

/**
 * The visualizer runs the repository's NTT code with a small prime so every number fits in a cell:
 * MOD = 97 = 3 * 2^5 + 1 has a primitive root 5, so transform lengths up to 32 work.
 * The template uses 998244353 and root 3; the loops are identical.
 */
export const MOD = 97;
export const ROOT = 5;
export const EXAMPLE_A = [1, 2, 3];
export const EXAMPLE_B = [4, 5];

export type Stage = 'pad' | 'ntt-a' | 'ntt-b' | 'mul' | 'intt' | 'done';

export interface Butterfly {
	top: number;
	bot: number;
	/** Twiddle multiplied into the bottom input. */
	w: number;
	/** Power k of w = wlen^k. */
	k: number;
}

export interface FftState {
	stage: Stage;
	n: number;
	resultSize: number;
	a: number[];
	b: number[];
	/** Transformed arrays (null until computed). */
	A: number[] | null;
	B: number[] | null;
	C: number[] | null;
	c: number[] | null;
	/** Index being multiplied in the 'mul' stage (-1 = none). */
	mulAt: number;
	/** Diagram of the transform in progress (null outside transforms). */
	diagram: {
		which: 'a' | 'b' | 'inv';
		/** cols[0] = input, cols[1] = bit-reversed, cols[s + 1] = after stage s (len = 2^s). null = not computed yet. */
		cols: (number | null)[][];
		/** Column currently being produced. */
		col: number;
		/** Butterfly being executed now (stage columns only). */
		active: Butterfly[];
		/** Butterflies of the current stage already done. */
		finished: Butterfly[];
		/** Swaps done so far in the bit-reversal column. */
		swaps: [number, number][];
		/** Current swap being performed. */
		swap: [number, number] | null;
		/** w used at each stage (index = stage number, 1-based). */
		wlens: number[];
		/** After the inverse transform: an extra last column holds the values multiplied by n^-1. */
		scaled: boolean;
	} | null;
}

export const modPow = (a: number, e: number, m = MOD) => {
	let r = 1;
	let b = ((a % m) + m) % m;
	while (e > 0) {
		if (e & 1) r = (r * b) % m;
		b = (b * b) % m;
		e = Math.floor(e / 2);
	}
	return r;
};

export const log2 = (n: number) => Math.round(Math.log2(n));

export function bitReverse(i: number, bits: number) {
	let r = 0;
	for (let k = 0; k < bits; k++) if (i & (1 << k)) r |= 1 << (bits - 1 - k);
	return r;
}

export function lineOf(code: string, needle: string): number {
	return code.split('\n').findIndex((l) => l.includes(needle)) + 1;
}

/** Keeps the constants, ntt() and convolution() from the template (drops mod_pow's body context and main()). */
export function extractCode(template: string): string {
	const start = template.indexOf('static constexpr int MOD');
	const end = template.indexOf('\nint main');
	if (start < 0 || end < 0) return template;
	return template.slice(start, end).replace(/\s+$/, '');
}

export function bruteConvolution(a: number[], b: number[]) {
	const c = Array<number>(a.length + b.length - 1).fill(0);
	a.forEach((x, i) => b.forEach((y, j) => (c[i + j] += x * y)));
	return c;
}

/** Input lists: non-negative integers ≤ 20, each list ≤ 5 long, product length ≤ 8 and coefficients < MOD. */
export function parseList(text: string): number[] | null {
	const parts = text.split(/[\s,;]+/).filter(Boolean).map(Number);
	if (parts.length === 0 || parts.length > 5) return null;
	if (parts.some((x) => !Number.isInteger(x) || x < 0 || x > 20)) return null;
	return parts;
}
export function validPair(a: number[], b: number[]) {
	return a.length + b.length >= 3 && a.length + b.length - 1 <= 8 && bruteConvolution(a, b).every((x) => x < MOD);
}

/** Polynomial text like 1 + 2x + 3x². */
export function poly(c: number[], v = 'x') {
	const sup = (k: number) => String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
	const terms = c
		.map((x, k) => (x === 0 ? '' : k === 0 ? `${x}` : `${x === 1 ? '' : x}${v}${k > 1 ? sup(k) : ''}`))
		.filter(Boolean);
	return terms.length ? terms.join(' + ') : '0';
}

export function* run(aIn: number[], bIn: number[], code: string): Generator<Step<FftState>> {
	const L = {
		pad: lineOf(code, 'while (n < result_size) n <<= 1'),
		callA: lineOf(code, 'ntt(a, false)'),
		callB: lineOf(code, 'ntt(b, false)'),
		callInv: lineOf(code, 'ntt(a, true)'),
		swap: lineOf(code, 'if (i < j) swap(a[i], a[j])'),
		wlen: lineOf(code, 'int wlen = mod_pow(PRIMITIVE_ROOT, (MOD - 1) / len)'),
		wlenInv: lineOf(code, 'if (invert) wlen = mod_pow(wlen, MOD - 2)'),
		butterfly: lineOf(code, 'a[i + j] = u + v'),
		scale: lineOf(code, 'x = static_cast<int>(1LL * x * inv_n % MOD)'),
		mul: lineOf(code, 'a[i] = static_cast<int>(1LL * a[i] * b[i] % MOD)'),
		resize: lineOf(code, 'a.resize(result_size)'),
	};
	const resultSize = aIn.length + bIn.length - 1;
	let n = 1;
	while (n < resultSize) n <<= 1;
	const a = [...aIn, ...Array(n - aIn.length).fill(0)];
	const b = [...bIn, ...Array(n - bIn.length).fill(0)];
	const bits = log2(n);

	let st: FftState = { stage: 'pad', n, resultSize, a, b, A: null, B: null, C: null, c: null, mulAt: -1, diagram: null };
	const snap = (): FftState => ({
		...st,
		a: [...st.a],
		b: [...st.b],
		A: st.A && [...st.A],
		B: st.B && [...st.B],
		C: st.C && [...st.C],
		c: st.c && [...st.c],
		diagram: st.diagram && {
			...st.diagram,
			cols: st.diagram.cols.map((c) => [...c]),
			active: [...st.diagram.active],
			finished: [...st.diagram.finished],
			swaps: [...st.diagram.swaps],
			wlens: [...st.diagram.wlens],
		},
	});

	yield {
		state: snap(),
		line: L.pad,
		msg: 'pad',
		vars: { 'result_size': resultSize, n, MOD, g: ROOT },
		args: { pa: poly(aIn), pb: poly(bIn), la: aIn.length, lb: bIn.length },
	};

	/** Runs ntt() on `input`, yielding steps; `detailed` = one step per butterfly / swap. */
	function* transform(input: number[], which: 'a' | 'b' | 'inv', detailed: boolean): Generator<Step<FftState>, number[]> {
		const invert = which === 'inv';
		const cols: (number | null)[][] = [[...input], ...Array.from({ length: bits + 1 }, () => Array<number | null>(n).fill(null))];
		const d = { which, cols, col: 1, active: [] as Butterfly[], finished: [] as Butterfly[], swaps: [] as [number, number][], swap: null as [number, number] | null, wlens: [] as number[], scaled: false };
		st = { ...st, diagram: d };
		const name = which === 'a' ? 'a' : which === 'b' ? 'b' : 'Ĉ';

		// bit reversal
		const arr = [...input];
		const pairs: [number, number][] = [];
		for (let i = 0; i < n; i++) {
			const j = bitReverse(i, bits);
			if (i < j) pairs.push([i, j]);
		}
		if (detailed) {
			d.cols[1] = [...arr];
			yield { state: snap(), line: L.swap, msg: 'bitrev.start', vars: { n, bits }, args: { name } };
			for (const [i, j] of pairs) {
				[arr[i], arr[j]] = [arr[j], arr[i]];
				d.cols[1] = [...arr];
				d.swap = [i, j];
				d.swaps.push([i, j]);
				yield {
					state: snap(),
					line: L.swap,
					msg: 'bitrev.swap',
					vars: { i, j },
					args: { bi: i.toString(2).padStart(bits, '0'), bj: j.toString(2).padStart(bits, '0') },
				};
			}
			d.swap = null;
		} else {
			for (const [i, j] of pairs) {
				[arr[i], arr[j]] = [arr[j], arr[i]];
				d.swaps.push([i, j]);
			}
			d.cols[1] = [...arr];
			yield { state: snap(), line: L.swap, msg: 'bitrev.fast', vars: { n }, args: { name, swaps: pairs.length } };
		}

		// butterfly stages
		for (let s = 1, len = 2; len <= n; s++, len <<= 1) {
			let wlen = modPow(ROOT, (MOD - 1) / len);
			const wFwd = wlen;
			if (invert) wlen = modPow(wlen, MOD - 2);
			d.wlens[s] = wlen;
			d.col = s + 1;
			d.finished = [];
			d.active = [];
			const all: Butterfly[] = [];
			for (let i = 0; i < n; i += len) {
				let w = 1;
				for (let j = 0; j < len / 2; j++) {
					all.push({ top: i + j, bot: i + j + len / 2, w, k: j });
					w = (w * wlen) % MOD;
				}
			}
			if (detailed) {
				yield {
					state: snap(),
					line: invert ? L.wlenInv : L.wlen,
					msg: 'stage.start',
					vars: { len, wlen, half: len / 2 },
					args: { blocks: n / len, exp: (MOD - 1) / len, g: ROOT },
				};
			}
			for (const bf of all) {
				const u = arr[bf.top];
				const v = (arr[bf.bot] * bf.w) % MOD;
				arr[bf.top] = (u + v) % MOD;
				arr[bf.bot] = (u - v + MOD) % MOD;
				d.cols[s + 1][bf.top] = arr[bf.top];
				d.cols[s + 1][bf.bot] = arr[bf.bot];
				if (detailed) {
					d.active = [bf];
					yield {
						state: snap(),
						line: L.butterfly,
						msg: bf.w === 1 ? 'bf.one' : 'bf.tw',
						vars: { len, top: bf.top, bot: bf.bot, w: bf.w, u, v, [`a[${bf.top}]`]: arr[bf.top], [`a[${bf.bot}]`]: arr[bf.bot] },
						args: { x: cols[s][bf.bot]!, k: bf.k, sum: arr[bf.top], diff: arr[bf.bot] },
					};
					d.finished.push(bf);
				}
			}
			if (!detailed) {
				d.active = all;
				yield {
					state: snap(),
					line: L.butterfly,
					msg: invert ? 'stage.fastInv' : 'stage.fast',
					vars: { len, wlen },
					args: { count: all.length, name, wf: wFwd },
				};
				d.finished = all;
			}
			d.active = [];
		}
		return arr;
	}

	// NTT(a)
	st = { ...st, stage: 'ntt-a' };
	const A = yield* transform(a, 'a', true);
	st = { ...st, A: [...A] };
	if (st.diagram) {
		st.diagram.active = [];
		st.diagram.finished = [];
		st.diagram.col = bits + 2;
	}
	yield {
		state: snap(),
		line: L.callA,
		msg: 'ntt.doneA',
		vars: { 'â': A.join(', ') },
		args: { w: modPow(ROOT, (MOD - 1) / n), n, first: A[0], sum: a.reduce((x, y) => x + y, 0) % MOD },
	};

	// NTT(b)
	st = { ...st, stage: 'ntt-b' };
	const B = yield* transform(b, 'b', false);
	st = { ...st, B: [...B] };
	if (st.diagram) {
		st.diagram.active = [];
		st.diagram.finished = [];
		st.diagram.col = bits + 2;
	}
	yield { state: snap(), line: L.callB, msg: 'ntt.doneB', vars: { 'b̂': B.join(', ') }, args: { n } };

	// pointwise multiply
	st = { ...st, stage: 'mul', diagram: null, C: Array(n).fill(null) };
	const C: number[] = [];
	for (let i = 0; i < n; i++) {
		C.push((A[i] * B[i]) % MOD);
		st = { ...st, C: [...C, ...Array(n - C.length).fill(null)], mulAt: i };
		yield {
			state: snap(),
			line: L.mul,
			msg: i === 0 ? 'mul.first' : 'mul',
			vars: { i, 'â[i]': A[i], 'b̂[i]': B[i], 'ĉ[i]': C[i] },
			args: { ai: A[i], bi: B[i], ci: C[i], prod: A[i] * B[i] },
		};
	}
	st = { ...st, mulAt: -1, C: [...C] };

	// inverse NTT
	st = { ...st, stage: 'intt' };
	const raw = yield* transform(C, 'inv', false);
	const invN = modPow(n, MOD - 2);
	const scaled = raw.map((x) => (x * invN) % MOD);
	if (st.diagram) {
		st.diagram.active = [];
		st.diagram.finished = [];
		st.diagram.cols.push([...scaled]);
		st.diagram.col = bits + 3;
		st.diagram.scaled = true;
	}
	yield {
		state: snap(),
		line: L.scale,
		msg: 'scale',
		vars: { n, 'inv_n': invN },
		args: { check: (n * invN) % MOD },
	};

	st = { ...st, stage: 'done', diagram: null, c: scaled };
	yield {
		state: snap(),
		line: L.resize,
		msg: n === resultSize ? 'done0' : 'done',
		vars: { c: scaled.slice(0, resultSize).join(', ') },
		args: { pa: poly(aIn), pb: poly(bIn), pc: poly(scaled.slice(0, resultSize)), tail: n - resultSize, n },
	};
}

export const messages: Messages = {
	en: {
		pad: 'Multiply A(x) = {pa} by B(x) = {pb}. The product has {la} + {lb} − 1 = {result_size} coefficients, so pad both arrays with zeros to n = {n} (a power of two). Small prime here: MOD = {MOD}.',
		'bitrev.start': 'Transform {name}. Step 1: reorder by bit reversal, so the butterflies can work on neighbouring blocks in place. Index i goes to the index whose {bits}-bit binary is reversed.',
		'bitrev.swap': 'Swap positions {i} and {j}: {bi} reversed is {bj}.',
		'bitrev.fast': 'Transform {name}: same algorithm. Bit-reversal ({swaps} swaps) first.',
		'stage.start': 'Stage len = {len}: {blocks} block(s) of {len}. Root of unity wlen = g^((MOD−1)/len) = {g}^{exp} = {wlen} (wlen^{len} ≡ 1).',
		'bf.one': 'Butterfly ({top}, {bot}) with w = 1: u = {u}, v = {v}. Top ← u + v = {sum}, bottom ← u − v = {diff} (mod 97).',
		'bf.tw': 'Butterfly ({top}, {bot}) with w = wlen^{k} = {w}: v = {x} · {w} mod 97 = {v}. Top ← u + v = {sum}, bottom ← u − v = {diff}.',
		'stage.fast': 'Stage len = {len} (wlen = {wlen}): all {count} butterflies of this stage at once.',
		'stage.fastInv': 'Inverse stage len = {len}: the same butterflies but with wlen = {wf}⁻¹ = {wlen} ({count} butterflies).',
		'ntt.doneA': 'Done: â[k] = A(w^k) for w = {w}, the n = {n}-th root of unity. Point-value form! (Check: â[0] = A(1) = sum of coefficients = {first}.)',
		'ntt.doneB': 'Done: b̂ holds the values of B at the same {n} points.',
		'mul.first': 'At each point, C(x) = A(x) · B(x). So just multiply values: ĉ[{i}] = {ai} · {bi} = {prod} ≡ {ci}.',
		mul: 'ĉ[{i}] = {ai} · {bi} = {prod} ≡ {ci} (mod 97).',
		scale: 'The inverse transform gives n · c, so multiply by n⁻¹ = {inv_n} (since {n} · {inv_n} ≡ {check}).',
		done0: 'Coefficients are back: ({pa})({pb}) = {pc}. Exactly n = {n} coefficients, no padding to drop.',
		done: 'Coefficients are back: ({pa})({pb}) = {pc}. The last {tail} padded entries are 0 and are dropped by resize().',
	},
	vi: {
		pad: 'Nhân đa thức A(x) = {pa} với B(x) = {pb}. Tích có {la} + {lb} − 1 = {result_size} hệ số, nên thêm số 0 vào cả hai mảng tới n = {n} (lũy thừa của 2). Ở đây dùng số nguyên tố nhỏ MOD = {MOD}.',
		'bitrev.start': 'Biến đổi {name}. Bước 1: sắp lại theo đảo bit (bit reversal), để các phép bướm làm việc trên các khối kề nhau ngay tại chỗ. Chỉ số i đổi chỗ với chỉ số có {bits} bit nhị phân bị đảo ngược.',
		'bitrev.swap': 'Đổi chỗ vị trí {i} và {j}: đảo {bi} được {bj}.',
		'bitrev.fast': 'Biến đổi {name}: cùng thuật toán. Đảo bit trước ({swaps} lần đổi chỗ).',
		'stage.start': 'Tầng len = {len}: {blocks} khối, mỗi khối {len} phần tử. Căn đơn vị wlen = g^((MOD−1)/len) = {g}^{exp} = {wlen} (wlen^{len} ≡ 1).',
		'bf.one': 'Phép bướm (butterfly) ({top}, {bot}) với w = 1: u = {u}, v = {v}. Trên ← u + v = {sum}, dưới ← u − v = {diff} (mod 97).',
		'bf.tw': 'Phép bướm ({top}, {bot}) với w = wlen^{k} = {w}: v = {x} · {w} mod 97 = {v}. Trên ← u + v = {sum}, dưới ← u − v = {diff}.',
		'stage.fast': 'Tầng len = {len} (wlen = {wlen}): làm cả {count} phép bướm của tầng một lúc.',
		'stage.fastInv': 'Tầng ngược len = {len}: vẫn các phép bướm đó nhưng với wlen = {wf}⁻¹ = {wlen} ({count} phép bướm).',
		'ntt.doneA': 'Xong: â[k] = A(w^k) với w = {w} là căn bậc n = {n} của đơn vị. Đây là dạng giá trị tại điểm! (Kiểm tra: â[0] = A(1) = tổng các hệ số = {first}.)',
		'ntt.doneB': 'Xong: b̂ chứa giá trị của B tại cùng {n} điểm đó.',
		'mul.first': 'Tại mỗi điểm, C(x) = A(x) · B(x). Nên chỉ cần nhân từng giá trị: ĉ[{i}] = {ai} · {bi} = {prod} ≡ {ci}.',
		mul: 'ĉ[{i}] = {ai} · {bi} = {prod} ≡ {ci} (mod 97).',
		scale: 'Biến đổi ngược cho ra n · c, nên nhân với n⁻¹ = {inv_n} (vì {n} · {inv_n} ≡ {check}).',
		done0: 'Đã có lại các hệ số: ({pa})({pb}) = {pc}. Đúng n = {n} hệ số, không có phần đệm cần bỏ.',
		done: 'Đã có lại các hệ số: ({pa})({pb}) = {pc}. {tail} phần tử đệm cuối bằng 0 và bị bỏ bởi resize().',
	},
};
