import { describe, expect, it } from "vitest";
import { checkDemoContract, checkErrors } from "../kit/stepper/demo-contract";
import { seeded } from "../kit/stepper/rng";
import { missingMessages } from "../kit/stepper/code";
import { collect } from "../kit/types";
import {
  binaryCounterTrace,
  daPhi,
  dequeOrder,
  dequeTrace,
  dynamicArrayTrace,
  multipopTrace,
  splitStacks,
  sum,
  type DqOp,
} from "./amortized";
import {
  DA_EXAMPLE,
  daMessages,
  dynamicArrayDemo,
  dynamicArraySteps,
} from "./dynamic-array";
import {
  DQ_CODE,
  DQ_EXAMPLE,
  dequeDemo,
  dequeSteps,
  dqMessages,
} from "./deque-split";
import { counterFigure, overview, stepIndex, thrashFigure } from "./figures";

const randOps = (r: () => number, n: number) => {
  const ops: ("+" | "-")[] = [];
  let size = 0;
  for (let i = 0; i < n; i++) {
    const op = size > 0 && r() < 0.45 ? "-" : "+";
    size += op === "+" ? 1 : -1;
    ops.push(op);
  }
  return ops;
};

describe("dynamic array", () => {
  it("overview: 12 pushes", () => {
    const ov = overview("en");
    expect(ov.m.rows[0]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(ov.m.rows[1]).toEqual([1, 2, 4, 4, 8, 8, 8, 8, 16, 16, 16, 16]);
    expect(ov.m.rows[2]).toEqual([1, 2, 3, 1, 5, 1, 1, 1, 9, 1, 1, 1]);
    expect(ov.m.rows[3]).toEqual([1, 2, 2, 4, 2, 4, 6, 8, 2, 4, 6, 8]);
    expect(ov.m.rows[4]).toEqual([2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]);
    expect(Object.keys(ov.m.colMarks).map(Number)).toEqual([1, 2, 4, 8]);
    expect(ov.totals).toEqual({
      actual: 27,
      amortized: 35,
      phiEnd: 8,
      copies: 15,
    });
  });

  it("push only: total actual < 3n, amortized <= 3, phi >= 0 (aggregate bound n + 2^floor(log2(n-1))... <= 3n)", () => {
    for (let n = 1; n <= 300; n++) {
      const tr = dynamicArrayTrace(new Array(n).fill("+"), 0);
      const total = sum(tr.map((s) => s.actual));
      expect(total).toBeLessThan(3 * n);
      // copies = 1 + 2 + 4 + ... + largest power of two below n
      let copies = 0;
      for (let p = 1; p < n; p *= 2) copies += p;
      expect(total).toBe(n + copies);
      expect(tr.every((s) => s.amortized <= 3 && s.phi >= 0)).toBe(true);
    }
    const n = 1_000_000;
    let copies = 0;
    for (let p = 1; p < n; p *= 2) copies += p;
    expect(copies).toBe(1_048_575);
  });

  it("rules q = 0 and q = 4: every amortized cost <= 3 on random sequences; q = 2 can exceed it", () => {
    const r = seeded(5);
    let worst2 = 0;
    for (let t = 0; t < 3000; t++) {
      const ops = randOps(r, 1 + Math.floor(r() * 60));
      for (const q of [0, 4] as const) {
        const tr = dynamicArrayTrace(ops, q);
        expect(Math.max(...tr.map((s) => s.amortized))).toBeLessThanOrEqual(3);
        expect(sum(tr.map((s) => s.actual))).toBeLessThanOrEqual(3 * tr.length);
        for (const s of tr) expect(s.size * 1).toBeLessThanOrEqual(s.cap);
        if (q === 4)
          for (const s of tr)
            if (s.cap > 1) expect(4 * s.size).toBeGreaterThan(s.cap / 2 - 1e-9);
      }
      worst2 = Math.max(
        worst2,
        ...dynamicArrayTrace(ops, 2).map((s) => s.amortized),
      );
    }
    expect(worst2).toBeGreaterThan(3);
  });

  it("thrashing figure: q = 2 copies on every operation, q = 4 never", () => {
    const bad = thrashFigure("en", 2);
    expect(bad.m.rows[0]).toEqual([16, 8, 16, 8, 16, 8]);
    expect(bad.m.rows[1]).toEqual([9, 9, 9, 9, 9, 9]);
    expect(bad.m.rows[2]).toEqual([3, 15, 3, 15, 3, 15]);
    expect(bad.total).toBe(54);
    const good = thrashFigure("en", 4);
    expect(good.m.rows[0]).toEqual([16, 16, 16, 16, 16, 16]);
    expect(good.m.rows[1]).toEqual([9, 1, 1, 1, 1, 1]);
    expect(good.total).toBe(14);
    // m alternating operations at size n cost about m (n + 1) with q = 2
    const n = 1024,
      m = 1000;
    const ops = [
      ...new Array(n).fill("+"),
      ...Array.from({ length: m }, (_, i) => (i % 2 ? "-" : "+")),
    ] as ("+" | "-")[];
    expect(
      sum(
        dynamicArrayTrace(ops, 2)
          .slice(n)
          .map((s) => s.actual),
      ),
    ).toBe(m * (n + 1));
    expect(
      sum(
        dynamicArrayTrace(ops, 4)
          .slice(n)
          .map((s) => s.actual),
      ),
    ).toBe(n + m);
  });

  it("demo example: 9 pushes, 7 pops, q = 4", () => {
    const tr = dynamicArrayTrace(DA_EXAMPLE.ops, 4);
    expect(tr.map((s) => s.cap)).toEqual([
      1, 2, 4, 4, 8, 8, 8, 8, 16, 16, 16, 16, 16, 8, 8, 4,
    ]);
    expect(tr.map((s) => s.actual)).toEqual([
      1, 2, 3, 1, 5, 1, 1, 1, 9, 1, 1, 1, 1, 5, 1, 3,
    ]);
    expect(tr.map((s) => s.amortized)).toEqual([
      2, 3, 3, 3, 3, 3, 3, 3, 3, -1, 3, 3, 3, -1, 3, 1,
    ]);
    expect(sum(tr.map((s) => s.actual))).toBe(37);
    expect(sum(tr.map((s) => s.amortized))).toBe(37 + daPhi(2, 4));
    const steps = collect(dynamicArraySteps(DA_EXAMPLE, "en"));
    expect(steps.length).toBe(18);
    expect(missingMessages(steps, daMessages)).toEqual([]);
    const last = steps[steps.length - 1];
    expect(last.args).toMatchObject({
      m: 16,
      ta: 37,
      tm: 37,
      phi: 0,
      bound: 48,
    });
    const ix = stepIndex();
    expect([ix.daGrow8, ix.daGrow16, ix.daShrink, ix.daDone]).toEqual([
      5, 9, 14, 17,
    ]);
  });

  it("meets the demo contract", () => {
    checkDemoContract(expect, dynamicArrayDemo);
    checkErrors(expect, dynamicArrayDemo, [
      { ops: "", q: "4" },
      { ops: "+ x", q: "4" },
      { ops: "+".repeat(25), q: "0" },
      { ops: "++", q: "3" },
    ]);
  });
});

describe("binary counter and multipop", () => {
  it("counter figure: 8 increments", () => {
    const c = counterFigure("en");
    expect(c.m.rows.map((r) => r[2])).toEqual([1, 2, 1, 3, 1, 2, 1, 4]);
    expect(c.m.rows.map((r) => r[3])).toEqual([1, 1, 2, 1, 2, 2, 3, 1]);
    expect(c.m.rows.map((r) => r[4])).toEqual([2, 2, 2, 2, 2, 2, 2, 2]);
    expect(c.m.rows[7][1]).toBe("1 0 0 0");
    expect(c.totalFlips).toBe(15);
  });
  it("n increments flip fewer than 2n bits; the wrap-around costs k with amortized 0", () => {
    for (let n = 1; n <= 2000; n++)
      expect(sum(binaryCounterTrace(n, 16).map((s) => s.flips))).toBeLessThan(
        2 * n,
      );
    const tr = binaryCounterTrace(16, 4);
    expect(tr[15]).toMatchObject({ value: 0, flips: 4, phi: 0, amortized: 0 });
    // exact total for n = 2^k: 2^(k+1) - 1
    expect(sum(binaryCounterTrace(1024, 16).map((s) => s.flips))).toBe(2047);
  });
  it("multipop: amortized at most 2 per push, at most 1 per multipop", () => {
    const r = seeded(9);
    for (let t = 0; t < 500; t++) {
      const ops = Array.from({ length: 40 }, () =>
        r() < 0.7 ? 1 : -Math.floor(r() * 6),
      );
      const tr = multipopTrace(ops);
      ops.forEach((o, i) =>
        expect(tr[i].amortized).toBeLessThanOrEqual(o >= 0 ? 2 : 1),
      );
      expect(sum(tr.map((s) => s.actual))).toBeLessThanOrEqual(2 * ops.length);
    }
  });
});

describe("two-stack deque", () => {
  it("split keeps the deque order and moves ceil(k/2)", () => {
    for (let k = 1; k <= 9; k++) {
      const from = Array.from({ length: k }, (_, i) => i + 1);
      const s = splitStacks(from, "half");
      expect(s.to.length).toBe(Math.ceil(k / 2));
      expect(s.from.length).toBe(Math.floor(k / 2));
      // pop_front with L empty: deque order before = R; after = reverse(L) + R
      expect(dequeOrder(s.to, s.from)).toEqual(from);
    }
  });

  it("matches a plain deque; half: every amortized cost <= 2, total <= 2m", () => {
    const r = seeded(11);
    for (let t = 0; t < 3000; t++) {
      const ops: DqOp[] = [];
      let size = 0;
      const m = 1 + Math.floor(r() * 50);
      for (let i = 0; i < m; i++) {
        const op: DqOp =
          size > 0 && r() < 0.5
            ? r() < 0.5
              ? "f-"
              : "b-"
            : r() < 0.5
              ? "f+"
              : "b+";
        size += op.endsWith("+") ? 1 : -1;
        ops.push(op);
      }
      const tr = dequeTrace(ops, "half");
      const ref: number[] = [];
      let next = 1;
      tr.forEach((s) => {
        if (s.op === "f+") ref.unshift(next++);
        else if (s.op === "b+") ref.push(next++);
        else if (s.op === "f-") expect(s.label).toBe(ref.shift());
        else expect(s.label).toBe(ref.pop());
        expect(dequeOrder(s.L, s.R)).toEqual(ref);
        expect(s.amortized).toBeLessThanOrEqual(2);
      });
      expect(sum(tr.map((s) => s.actual))).toBeLessThanOrEqual(2 * tr.length);
    }
  });

  it("example: half costs 16, all costs 28; alternating pops on n elements", () => {
    const half = dequeTrace(DQ_EXAMPLE.ops, "half");
    expect(half.map((s) => s.actual)).toEqual([1, 1, 1, 1, 1, 1, 7, 1, 1, 1]);
    expect(half.map((s) => s.amortized)).toEqual([
      2, 2, 2, 2, 2, 2, 2, 0, 2, 0,
    ]);
    expect(half[6]).toMatchObject({
      splitL: [3, 2, 1],
      splitR: [4, 5, 6],
      L: [3, 2],
      R: [4, 5, 6],
      label: 1,
      phiBefore: 6,
      phi: 1,
    });
    expect(sum(half.map((s) => s.actual))).toBe(16);
    const all = dequeTrace(DQ_EXAMPLE.ops, "all");
    expect(all.map((s) => s.actual)).toEqual([1, 1, 1, 1, 1, 1, 7, 6, 5, 4]);
    expect(sum(all.map((s) => s.actual))).toBe(28);
    const n = 1000;
    const ops: DqOp[] = [
      ...new Array(n).fill("b+"),
      ...Array.from({ length: n }, (_, i) => (i % 2 ? "b-" : "f-")),
    ] as DqOp[];
    expect(sum(dequeTrace(ops, "all").map((s) => s.actual))).toBe(
      n + n + (n * (n + 1)) / 2,
    );
    expect(
      sum(dequeTrace(ops, "half").map((s) => s.actual)),
    ).toBeLessThanOrEqual(4 * n);
    for (const k of [10, 100, 1000]) {
      const o: DqOp[] = [
        ...new Array(k).fill("b+"),
        ...Array.from({ length: k }, (_, i) => (i % 2 ? "b-" : "f-")),
      ] as DqOp[];
      expect(sum(dequeTrace(o, "half").map((s) => s.actual)), `k = ${k}`).toBe(
        3 * k,
      );
    }
  });

  it("demo steps, figures and contract", () => {
    const steps = collect(dequeSteps(DQ_EXAMPLE, "en"));
    expect(steps.length).toBe(13);
    expect(missingMessages(steps, dqMessages)).toEqual([]);
    expect(steps[steps.length - 1].args).toMatchObject({
      m: 10,
      ta: 16,
      tm: 16,
      bound: 20,
    });
    const ix = stepIndex();
    expect([ix.dqSplit, ix.dqPopAfter, ix.dqDone]).toEqual([7, 8, 12]);
    expect(DQ_CODE).toContain("void split(vector<T> &from, vector<T> &to)");
    expect(DQ_CODE).toContain("void pop_back()");
    checkDemoContract(expect, dequeDemo);
    checkErrors(expect, dequeDemo, [
      { ops: "", rule: "half" },
      { ops: "f+ x", rule: "half" },
      { ops: "f+", rule: "some" },
    ]);
  });
});
