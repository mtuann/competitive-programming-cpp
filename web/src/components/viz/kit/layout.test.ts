import { describe, expect, it } from 'vitest';
import { circleLayout, layeredLayout, layoutTree } from './layout';

describe('kit layout', () => {
	it('tidy tree: leaves get consecutive slots, parents are centered', () => {
		const pos = layoutTree([
			{ id: 1 },
			{ id: 2, parent: 1 },
			{ id: 3, parent: 1 },
			{ id: 4, parent: 2 },
			{ id: 5, parent: 2 },
		]);
		expect(pos.get(4)!.x).toBe(0);
		expect(pos.get(5)!.x).toBe(1);
		expect(pos.get(3)!.x).toBe(2);
		expect(pos.get(2)!.x).toBe(0.5);
		expect(pos.get(1)!.x).toBe(1.25);
		expect(pos.get(5)!.depth).toBe(2);
	});

	it('forest roots are laid out side by side', () => {
		const pos = layoutTree([{ id: 'a' }, { id: 'b' }, { id: 'c', parent: 'b' }]);
		expect(pos.get('a')!.x).toBe(0);
		expect(pos.get('c')!.x).toBe(1);
	});

	it('circle and layered layouts stay inside the unit square', () => {
		for (const p of circleLayout(7)) {
			expect(p.x).toBeGreaterThanOrEqual(0);
			expect(p.x).toBeLessThanOrEqual(1);
		}
		const l = layeredLayout([['s'], ['a', 'b'], ['t']]);
		expect(l.get('s')).toEqual({ x: 0, y: 0.5 });
		expect(l.get('b')).toEqual({ x: 0.5, y: 1 });
	});
});
