import { describe, expect, it } from 'vitest';
import { checkDemoContract, checkErrors } from '../kit/stepper/demo-contract';
import { missingMessages } from '../kit/stepper/code';
import { seeded } from '../kit/stepper/rng';
import { collect } from '../kit/types';
import { bfsOrder, childrenOf, isoDemo, isoSteps, L, parseParents, relabel, rootOf, type IsoInput } from './ahu';
import { EXAMPLE, frames, resultOf, runIso, TRAP_SEPARATE, TRAP_SHARED, VS_C } from './figures';

/** Brute force: are the rooted trees isomorphic? (all bijections that map root to root, n <= 8) */
function bruteIso(a: number[], b: number[]): boolean {
	const n = a.length - 1;
	if (b.length !== a.length) return false;
	const eb = new Set<string>();
	for (let v = 1; v <= n; v += 1) if (b[v]) eb.add(`${b[v]}-${v}`);
	const p = Array.from({ length: n + 1 }, (_, i) => i);
	const ra = rootOf(a);
	const rb = rootOf(b);
	let found = false;
	const rec = (k: number, used: boolean[]) => {
		if (found) return;
		if (k > n) {
			if (p[ra] !== rb) return;
			// parent edges of a map onto parent edges of b (directed parent -> child, so roots are respected)
			found = Array.from({ length: n }, (_, i) => i + 1).every((v) => !a[v] || eb.has(`${p[a[v]]}-${p[v]}`));
			return;
		}
		for (let x = 1; x <= n; x += 1)
			if (!used[x]) {
				used[x] = true;
				p[k] = x;
				rec(k + 1, used);
				used[x] = false;
			}
	};
	rec(1, Array(n + 1).fill(false));
	return found;
}

describe('tree isomorphism visualizer model', () => {
	it('engine contract', () => {
		checkDemoContract(expect, isoDemo, { minSteps: 8, maxSteps: 80 });
		checkErrors(expect, isoDemo, [
			{ a: '0 1 1', b: '0 1' },
			{ a: '0 0 1', b: '0 1 1' },
			{ a: '0 3 2', b: '0 1 1' },
			{ a: '0 1 9', b: '0 1 1' },
			{ a: '0', b: '0' },
			{ a: '0 1 1 1 1 1 1 1 1', b: '0 1 1 1 1 1 1 1 1' },
			{ a: 'x', b: '0 1' },
		]);
		expect(missingMessages(runIso(TRAP_SEPARATE), isoDemo.messages)).toEqual([]);
	});

	it('code panel lines exist in the template', () => {
		for (const [k, v] of Object.entries(L)) expect(v, k).toBeGreaterThan(0);
	});

	it('root ids agree with a brute force on random pairs (and relabelled copies)', () => {
		const rnd = seeded(7);
		let yes = 0;
		for (let round = 0; round < 300; round += 1) {
			const input = isoDemo.random(rnd);
			const r = resultOf(input);
			const iso = bruteIso(input.a, input.b);
			expect(r.rootA === r.rootB, JSON.stringify(input)).toBe(iso);
			if (iso) yes += 1;
			const c = relabel(rnd, input.a);
			const rc = resultOf({ a: input.a, b: c });
			expect(rc.rootA).toBe(rc.rootB);
		}
		expect(yes).toBeGreaterThan(50);
	});

	it('worked example numbers printed on the page (same as the C++ template demo)', () => {
		expect(bfsOrder(EXAMPLE.a)).toEqual([1, 2, 3, 4, 5, 6, 7]);
		expect(childrenOf(EXAMPLE.a)[1]).toEqual([2, 3, 4]);
		const r = resultOf(EXAMPLE);
		// template demo output on the same trees given as edges: "3 2 0 1 0 0 0" and "3 1 2 0 0 0 0", YES
		expect(r.typeA.slice(1)).toEqual([3, 2, 0, 1, 0, 0, 0]);
		expect(r.typeB.slice(1)).toEqual([3, 1, 2, 0, 0, 0, 0]);
		expect(r.dictSize).toBe(4);
		const f = frames();
		expect(f.count).toBe(19);
		const st = runIso();
		expect(st[f.bfsA].args).toMatchObject({ order: '1 2 3 4 5 6 7' });
		expect(st[f.newA4].args).toMatchObject({ sig: '(0)', id: 1 });
		expect(st[f.rootA].args).toMatchObject({ raw: '(2,0,1)', sig: '(0,1,2)', id: 3, kids: '2, 3, 4' });
		expect(st[f.reuseB3].args).toMatchObject({ sig: '(0,0)', id: 2 });
		expect(st[st.length - 1].msg).toBe('yes');
		// A against C: "4 1 1 1 0 0 0", root (1,1,1) is a new id 4, NO
		const c = resultOf(VS_C);
		expect(c.typeB.slice(1)).toEqual([4, 1, 1, 1, 0, 0, 0]);
		expect(c.rootA).toBe(3);
		expect(bruteIso(VS_C.a, VS_C.b)).toBe(false);
		const lc = runIso(VS_C);
		expect(lc[lc.length - 1].msg).toBe('no');
	});

	it('counterexample: a fresh dictionary for B says YES on non-isomorphic trees', () => {
		const sep = resultOf(TRAP_SEPARATE);
		expect([sep.rootA, sep.rootB]).toEqual([2, 2]);
		expect(bruteIso(TRAP_SEPARATE.a, TRAP_SEPARATE.b)).toBe(false);
		const sh = resultOf(TRAP_SHARED);
		// template demo output: "2 1 0 0" and "4 0 3 0", NO
		expect(sh.typeA.slice(1)).toEqual([2, 1, 0, 0]);
		expect(sh.typeB.slice(1)).toEqual([4, 0, 3, 0]);
		const last = runIso(TRAP_SEPARATE);
		expect(last[last.length - 1].msg).toBe('yes');
	});

	it('guided exercise answers', () => {
		// task 3: B = C
		expect(resultOf(VS_C).rootB).toBe(4);
		// task 4: A rerooted at vertex 2
		const rer = resultOf({ a: EXAMPLE.a, b: [0, 2, 0, 1, 1, 2, 2, 4] });
		expect(rer.typeB.slice(1)).toEqual([4, 5, 0, 1, 0, 0, 0]);
		expect(rer.rootB).toBe(5);
		expect(parseParents('2 0 1 1 2 2 4')).toEqual([0, 2, 0, 1, 1, 2, 2, 4]);
	});

	it('parser accepts any root and rejects cycles', () => {
		expect(parseParents('2 0 2')).toEqual([0, 2, 0, 2]);
		expect(parseParents('2 3 1')).toBeNull();
		const steps = collect(isoSteps({ a: [0, 2, 0, 2], b: [0, 0, 1, 1] }, 'vi'));
		expect(steps[steps.length - 1].msg).toBe('yes');
	});
});
