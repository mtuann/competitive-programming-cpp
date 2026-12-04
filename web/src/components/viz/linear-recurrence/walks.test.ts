import { describe, expect, it } from 'vitest';
import { triangleTrace, walkTable } from './figures';

describe('counting walks figures', () => {
	it('the table of the Graph Paths I sample matches the walk DP and the sample answer', () => {
		const w = walkTable('en');
		expect(w.matrix.rows).toEqual(w.dp);
		expect(w.answer).toBe(2);
		expect(w.Ak[0][2]).toBe(2);
		expect(w.matrix.rows.map((r) => r.join(' '))).toEqual(['1 0 0', '0 1 0', '0 0 1', '1 1 0', '0 1 1', '1 1 1', '1 2 1', '1 2 2', '2 3 2']);
		expect(walkTable('vi').matrix.rows).toEqual(w.matrix.rows);
	});
	it('trace(A^3) = 6 triangles on the CSES Graph Girth sample', () => {
		expect(triangleTrace(5, [[1, 2], [1, 3], [2, 4], [2, 5], [3, 4], [4, 5]])).toEqual({ trace: 6, triangles: 1 });
		expect(triangleTrace(4, [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]])).toEqual({ trace: 24, triangles: 4 });
	});
});
