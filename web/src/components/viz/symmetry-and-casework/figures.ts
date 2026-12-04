/**
 * Static figures of the Symmetry And Casework page (EN and VI), computed from model.ts. Each helper returns Matrix
 * props (plus a legend); figures.test.ts checks every number the page prints.
 */
import type { Mark } from '../kit/marks';
import type { Lang } from '../kit/types';
import { grid, solve, strictCases, SAMPLE } from './model';

type Marks = Record<string, Mark | undefined>;

const T = {
	en: {
		spiral: 'the spiral',
		mirrorTitle: 'reflected in the diagonal',
		mirror: 'The same grid reflected in the diagonal: cell (y, x) shows the value of (x, y).',
		ovCaption: 'Layer z = max(y, x) holds the numbers (z − 1)² + 1 .. z². Even layers run down column z, then left; odd layers run right along row z, then up. After the reflection, every odd layer runs like an even one.',
		even: 'even layer',
		odd: 'odd layer',
		layer: (y: number, x: number, z: number, lo: number, hi: number) => `Query (${y}, ${x}): z = max(y, x) = ${z}, and layer ${z} holds ${lo}..${hi}.`,
		reflect: (y: number, x: number, ny: number, nx: number, z: number) => `Layer ${z} is odd: reflect, and (${y}, ${x}) becomes (${ny}, ${nx}); layer ${z} now runs down column ${z}, then left, like an even layer.`,
		casesCaption: (z: number, top: number, corner: number, last: number) =>
			`Even layer ${z}. Case 1 (x = z): value = (z − 1)² + y, from ${top} at the top to ${corner} at the corner. Case 2 (y = z, x < z): value = z² − x + 1, up to ${last} at x = 1.`,
		answers: (list: string) => `The sample queries: ${list}.`,
		gap: (k: number) => `Two strict cases "x > y" and "y > x": the ${k} diagonal cells get no value.`,
		short: (y: number, x: number) => `query (${y}, ${x})`,
		layerTitle: (z: number) => `layer ${z}`,
		sampleTitle: 'the sample',
		gapTitle: 'strict cases',
		case1: 'case 1: column z',
		case2: 'case 2: row z',
		current: 'the query cell',
		layerBand: 'its layer',
		earlier: 'earlier layers',
		answer: 'answered',
		missed: 'no case applies',
	},
	vi: {
		spiral: 'xoắn ốc',
		mirrorTitle: 'đối xứng qua đường chéo',
		mirror: 'Cùng lưới đó lấy đối xứng qua đường chéo: ô (y, x) mang giá trị của ô (x, y).',
		ovCaption: 'Lớp z = max(y, x) chứa các số (z − 1)² + 1 .. z². Lớp chẵn đi xuống theo cột z rồi sang trái; lớp lẻ đi sang phải theo hàng z rồi đi lên. Sau phép đối xứng, mọi lớp lẻ đi giống hệt một lớp chẵn.',
		even: 'lớp chẵn',
		odd: 'lớp lẻ',
		layer: (y: number, x: number, z: number, lo: number, hi: number) => `Truy vấn (${y}, ${x}): z = max(y, x) = ${z}, và lớp ${z} chứa ${lo}..${hi}.`,
		reflect: (y: number, x: number, ny: number, nx: number, z: number) => `Lớp ${z} lẻ: lấy đối xứng, (${y}, ${x}) thành (${ny}, ${nx}); lớp ${z} giờ đi xuống cột ${z} rồi sang trái, giống một lớp chẵn.`,
		casesCaption: (z: number, top: number, corner: number, last: number) =>
			`Lớp chẵn ${z}. Trường hợp 1 (x = z): giá trị = (z − 1)² + y, từ ${top} ở đỉnh đến ${corner} ở góc. Trường hợp 2 (y = z, x < z): giá trị = z² − x + 1, đến ${last} tại x = 1.`,
		answers: (list: string) => `Các truy vấn của ví dụ: ${list}.`,
		gap: (k: number) => `Hai trường hợp ngặt "x > y" và "y > x": ${k} ô trên đường chéo không nhận giá trị nào.`,
		short: (y: number, x: number) => `truy vấn (${y}, ${x})`,
		layerTitle: (z: number) => `lớp ${z}`,
		sampleTitle: 'ví dụ',
		gapTitle: 'trường hợp ngặt',
		case1: 'trường hợp 1: cột z',
		case2: 'trường hợp 2: hàng z',
		current: 'ô được hỏi',
		layerBand: 'lớp của nó',
		earlier: 'các lớp trước',
		answer: 'đã trả lời',
		missed: 'không trường hợp nào áp dụng',
	},
} as const;

const heads = (n: number, p: string) => Array.from({ length: n }, (_, i) => `${p}=${i + 1}`);
const z = (r: number, c: number) => Math.max(r, c) + 1; // 0-based cell -> its layer

function base(n: number) {
	return { rowHeaders: heads(n, 'y'), colHeaders: heads(n, 'x'), cellWidth: 40 };
}

/** Overview: the 5 x 5 spiral colored by layer parity, and its reflection in the diagonal. */
export function overview(lang: Lang) {
	const t = T[lang];
	const g = grid(5);
	const parity = (layer: number): Mark => (layer % 2 === 0 ? 'visited' : 'candidate');
	const marks: Marks = {};
	for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) marks[`${r},${c}`] = parity(z(r, c));
	return {
		spiral: { ...base(5), rows: g, marks, title: t.spiral },
		mirror: { ...base(5), rows: g.map((row, r) => row.map((_, c) => g[c][r])), marks, title: t.mirrorTitle, caption: `${t.mirror} ${t.ovCaption}` },
		legend: [
			{ mark: 'visited' as Mark, label: t.even },
			{ mark: 'candidate' as Mark, label: t.odd },
		],
	};
}

/** Step 1: the layer of the query (2, 3). */
export function layerStep(lang: Lang, y = 2, x = 3, n = 5) {
	const t = T[lang];
	const s = solve(y, x);
	const marks: Marks = {};
	for (let r = 0; r < n; r++)
		for (let c = 0; c < n; c++) {
			const l = z(r, c);
			marks[`${r},${c}`] = l < s.z ? 'muted' : l === s.z ? 'range' : undefined;
		}
	marks[`${y - 1},${x - 1}`] = 'active';
	return {
		...base(n),
		rows: grid(n),
		marks,
		title: t.short(y, x),
		caption: t.layer(y, x, s.z, (s.z - 1) * (s.z - 1) + 1, s.z * s.z),
		legend: [
			{ mark: 'active' as Mark, label: t.current },
			{ mark: 'range' as Mark, label: t.layerBand },
			{ mark: 'muted' as Mark, label: t.earlier },
		],
	};
}

/** Step 2: the reflected grid, with the reflected query cell. */
export function reflectStep(lang: Lang, y = 2, x = 3, n = 5) {
	const t = T[lang];
	const s = solve(y, x);
	const g = grid(n);
	const marks: Marks = {};
	for (let r = 0; r < n; r++)
		for (let c = 0; c < n; c++) {
			const l = z(r, c);
			marks[`${r},${c}`] = l < s.z ? 'muted' : l === s.z ? 'range' : undefined;
		}
	marks[`${s.ny - 1},${s.nx - 1}`] = 'active';
	return { ...base(n), rows: g.map((row, r) => row.map((_, c) => g[c][r])), marks, title: t.mirrorTitle, caption: t.reflect(y, x, s.ny, s.nx, s.z) };
}

/** Step 3: the two cases of an even layer (z = 4). */
export function casesStep(lang: Lang, layer = 4) {
	const t = T[lang];
	const g = grid(layer);
	const marks: Marks = {};
	for (let r = 0; r < layer; r++)
		for (let c = 0; c < layer; c++) {
			const l = z(r, c);
			if (l < layer) marks[`${r},${c}`] = 'muted';
			else marks[`${r},${c}`] = c === layer - 1 ? 'visited' : 'candidate';
		}
	return {
		...base(layer),
		rows: g,
		marks,
		title: t.layerTitle(layer),
		caption: t.casesCaption(layer, g[0][layer - 1], g[layer - 1][layer - 1], g[layer - 1][0]),
		legend: [
			{ mark: 'visited' as Mark, label: t.case1 },
			{ mark: 'candidate' as Mark, label: t.case2 },
			{ mark: 'muted' as Mark, label: t.earlier },
		],
	};
}

/** Step 4: the three sample queries on the 4 x 4 corner. */
export function answersStep(lang: Lang) {
	const t = T[lang];
	const marks: Marks = {};
	for (const q of SAMPLE) marks[`${q.y - 1},${q.x - 1}`] = 'done';
	const list = SAMPLE.map((q) => `(${q.y}, ${q.x}) → ${solve(q.y, q.x).value}`).join(', ');
	return { ...base(4), rows: grid(4), marks, title: t.sampleTitle, caption: t.answers(list), legend: [{ mark: 'done' as Mark, label: t.answer }] };
}

/** Wrong Reasoning 1: the diagonal cells that two strict cases miss. */
export function gapFigure(lang: Lang, n = 5) {
	const t = T[lang];
	const marks: Marks = {};
	let k = 0;
	const rows = Array.from({ length: n }, (_, r) =>
		Array.from({ length: n }, (_, c) => {
			const v = strictCases(r + 1, c + 1);
			if (v === null) {
				marks[`${r},${c}`] = 'bad';
				k++;
				return '?';
			}
			return v;
		}),
	);
	return { ...base(n), rows, marks, title: t.gapTitle, caption: t.gap(k), legend: [{ mark: 'bad' as Mark, label: t.missed }] };
}
