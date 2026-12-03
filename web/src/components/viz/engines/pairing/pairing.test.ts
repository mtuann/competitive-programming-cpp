import { describe, expect, it } from 'vitest';
import { PairCanvas, columnLayout } from './types';

describe('pairing engine', () => {
	it('columnLayout keeps both columns in [0,1] and centers the shorter one', () => {
		for (const [nl, nr] of [[1, 1], [4, 4], [2, 6], [6, 3]]) {
			const lay = columnLayout(nl, nr);
			expect(lay.left).toHaveLength(nl);
			expect(lay.right).toHaveLength(nr);
			for (const p of [...lay.left, ...lay.right]) expect(p.y >= 0 && p.y <= 1).toBe(true);
		}
		const lay = columnLayout(2, 4);
		expect(lay.left[0].y + lay.left[1].y).toBeCloseTo(1);
	});
	it('PairCanvas snapshots marks and does not leak later changes', () => {
		const c = new PairCanvas(2, 3);
		c.markL(1, 'active');
		const s1 = c.step('a', { edges: [{ u: 1, v: 2, mark: 'done' }], rightMarks: { 3: 'bad' } });
		c.markL(1, 'done');
		c.subR(2, 'x');
		const s2 = c.step('b');
		expect(s1.state.left[0].mark).toBe('active');
		expect(s1.state.right[2].mark).toBe('bad');
		expect(s1.state.right[1].sub).toBeUndefined();
		expect(s2.state.left[0].mark).toBe('done');
		expect(s2.state.right[2].mark).toBeUndefined();
		expect(s2.state.right[1].sub).toBe('x');
		expect(s1.state.edges).toEqual([{ u: 1, v: 2, mark: 'done' }]);
	});
});
