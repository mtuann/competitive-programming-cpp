/**
 * Model of CSES 1071 Number Spiral for the Symmetry And Casework page. Rows y and columns x are 1-based, as in the
 * statement. `layerCells` is the brute force (it walks the cells of one layer in the order of the picture);
 * `spiral` is the formula of the page (reflect an odd layer, then two cases). The wrong versions are the ones the
 * page shows in Wrong Reasoning.
 */

export type Cell = [number, number]; // [y, x]

/** The cells of layer z (the cells with max(y, x) = z) in the order the spiral numbers them. */
export function layerCells(z: number): Cell[] {
	const out: Cell[] = [];
	if (z % 2 === 0) {
		for (let y = 1; y <= z; y++) out.push([y, z]); // down column z
		for (let x = z - 1; x >= 1; x--) out.push([z, x]); // then left along row z
	} else {
		for (let x = 1; x <= z; x++) out.push([z, x]); // right along row z
		for (let y = z - 1; y >= 1; y--) out.push([y, z]); // then up column z
	}
	return out;
}

/** Brute force: count the cells of the earlier layers, then walk layer z cell by cell. */
export function brute(y: number, x: number): number {
	const z = Math.max(y, x);
	let before = 0;
	for (let k = 1; k < z; k++) before += 2 * k - 1;
	const cells = layerCells(z);
	const i = cells.findIndex(([cy, cx]) => cy === y && cx === x);
	return before + i + 1;
}

/** The n x n top-left corner of the spiral, built by the brute force. grid[y-1][x-1]. */
export function grid(n: number): number[][] {
	return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => brute(r + 1, c + 1)));
}

/** Which case of the page a query falls in, after the reflection. */
export interface Solved {
	z: number;
	reflected: boolean;
	/** Coordinates after the reflection (an even-layer picture). */
	ny: number;
	nx: number;
	/** 'column' = on column z, corner included; 'row' = on row z, left of the corner. */
	kase: 'column' | 'row';
	value: number;
}

/** The page's solution: z = max(y, x); reflect an odd layer in the diagonal; then two cases. */
export function solve(y: number, x: number): Solved {
	const z = Math.max(y, x);
	const reflected = z % 2 === 1;
	const [ny, nx] = reflected ? [x, y] : [y, x];
	if (nx === z) return { z, reflected, ny, nx, kase: 'column', value: (z - 1) * (z - 1) + ny };
	return { z, reflected, ny, nx, kase: 'row', value: z * z - nx + 1 };
}

export const spiral = (y: number, x: number) => solve(y, x).value;

/** Wrong Reasoning 1: two strict cases "y > x" and "x > y"; the diagonal falls in neither (null). */
export function strictCases(y: number, x: number): number | null {
	const z = Math.max(y, x);
	const [ny, nx] = z % 2 === 1 ? [x, y] : [y, x];
	if (nx > ny) return (z - 1) * (z - 1) + ny;
	if (ny > nx) return z * z - nx + 1;
	return null;
}

/** Wrong Reasoning 2: every layer treated like an even one (no reflection). */
export function noReflect(y: number, x: number): number {
	const z = Math.max(y, x);
	return x === z ? (z - 1) * (z - 1) + y : z * z - x + 1;
}

/** Wrong Reasoning 3: z * z in 32-bit signed arithmetic (what `int` does in C++, two's complement wrap). */
export function int32Square(z: number): number {
	return Math.imul(z, z);
}

/** The CSES sample: queries and answers. */
export const SAMPLE: { y: number; x: number; out: number }[] = [
	{ y: 2, x: 3, out: 8 },
	{ y: 1, x: 1, out: 1 },
	{ y: 4, x: 2, out: 15 },
];

/** The 5 x 5 picture of the statement. */
export const PICTURE = [
	[1, 2, 9, 10, 25],
	[4, 3, 8, 11, 24],
	[5, 6, 7, 12, 23],
	[16, 15, 14, 13, 22],
	[17, 18, 19, 20, 21],
];
