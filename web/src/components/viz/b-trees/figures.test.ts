import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { seeded } from '../kit/stepper/rng';
import { bruteKeys, btreeDemo, btreeSteps, L, type BTreeFrame, type BTreeInput } from './model';
import { EXAMPLE, frames, runBTree } from './figures';
import { collect } from '../kit/types';

/** Structural check of a frame: keys sorted in-order, every non-root node t-1..2t-1 keys, leaves at one depth. */
function checkShape(f: BTreeFrame, t: number) {
	const byParent = new Map<number | null, BTreeFrame['nodes']>();
	for (const n of f.nodes) byParent.set(n.parent, [...(byParent.get(n.parent) ?? []), n]);
	const leafDepths = new Set<number>();
	const keysOf = (label: string) => (label === '∅' ? [] : label.split(' · ').map(Number));
	const walk = (id: number, depth: number, isRoot: boolean) => {
		const n = f.nodes.find((x) => x.id === id)!;
		const k = keysOf(n.label);
		if (!isRoot) {
			expect(k.length).toBeGreaterThanOrEqual(t - 1);
			expect(k.length).toBeLessThanOrEqual(2 * t - 1);
		}
		const kids = byParent.get(id) ?? [];
		if (kids.length === 0) leafDepths.add(depth);
		else expect(kids.length).toBe(k.length + 1);
		for (const c of kids) walk(c.id, depth + 1, false);
	};
	walk(f.nodes[0].id, 0, true);
	expect(leafDepths.size).toBe(1);
	expect([...f.keys]).toEqual([...f.keys].sort((a, b) => a - b));
}

describe('B-tree visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, btreeDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, btreeDemo, [
			{ t: '4', ops: '+1' },
			{ t: 'x', ops: '+1' },
			{ t: '2', ops: '' },
			{ t: '2', ops: '+100' },
			{ t: '2', ops: '*3' },
			{ t: '2', ops: Array.from({ length: 17 }, (_, i) => `+${i}`).join(' ') },
		]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('keys agree with a brute force; every completed operation leaves a valid B-tree', () => {
		const rnd = seeded(5);
		for (let round = 0; round < 400; round += 1) {
			const t = rnd() < 0.5 ? 2 : 3;
			const n = 1 + Math.floor(rnd() * 16);
			const ops = Array.from({ length: n }, () => ({ t: (rnd() < 0.6 ? '+' : '-') as '+' | '-', x: Math.floor(rnd() * 20) }));
			const input: BTreeInput = { t, ops };
			const st = collect(btreeSteps(input, 'en'), 2000);
			expect(st.at(-1)!.state.keys, JSON.stringify(input)).toEqual(bruteKeys(input));
			for (const s of st) if (s.msg === 'opDone') checkShape(s.state, t);
		}
	});

	it('the numbers the page prints', () => {
		const f = frames();
		const st = runBTree();
		expect(f.count).toBe(63);
		const ov = st[f.overview].state;
		expect(ov.height).toBe(3);
		expect(ov.nodeCount).toBe(7);
		expect(ov.nodes.map((n) => n.label)).toEqual(['40', '20', '10', '30', '60', '50', '70 · 80 · 90']);
		expect(st[f.rootSplit].state.nodes.map((n) => n.label)).toEqual(['20', '10', '30']);
		expect(st[f.splitChild].state.nodes.map((n) => n.label)).toEqual(['20 · 40', '10', '30', '50']);
		expect(st[f.case2c].state.nodes.map((n) => n.label)).toEqual(['∅', '20 · 40 · 60', '10', '30', '50', '70 · 80 · 90']);
		expect(st[f.shrink].state.nodes.map((n) => n.label)).toEqual(['20 · 60', '10', '30 · 50', '70 · 80 · 90']);
		expect(st[f.borrow].state.nodes.map((n) => n.label)).toEqual(['30 · 60', '10 · 20', '50', '70 · 80 · 90']);
		expect(st[f.merge].state.nodes.map((n) => n.label)).toEqual(['60', '20 · 30 · 50', '70 · 90']);
		expect(st[f.case2a].state.nodes.map((n) => n.label)).toEqual(['50', '30 · 50', '70 · 90']);
		expect(st.at(-1)!.state.keys).toEqual([30, 50, 70, 90]);
		// the root sz of the overview is the number of keys
		expect(ov.nodes[0].sub).toBe('sz 9');
		expect(EXAMPLE.ops.length).toBe(14);
	});
});
