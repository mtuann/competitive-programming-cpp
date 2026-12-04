/**
 * Pure models for the Amortized Analysis page: a dynamic array (doubling, optional halving rule), a binary counter,
 * a multipop stack, and the two-stack deque that splits in half (templates/data-structures/swag-deque.cpp).
 * Each trace records, per operation, the actual cost, the potential before and after, and the amortized cost
 * actual + (phi after - phi before), so the page and the tests read the same numbers.
 */

/** 0 = never shrink; 2 = halve when at most half full (thrashes); 4 = halve when at most a quarter full (CLRS). */
export type ShrinkRule = 0 | 2 | 4;

export interface DaStep {
  op: "+" | "-";
  size: number;
  cap: number;
  /** Elements copied into a new buffer by this operation (0 when no resize). */
  copies: number;
  grew: boolean;
  shrank: boolean;
  /** 1 for the write or the removal, plus the copies. */
  actual: number;
  phiBefore: number;
  phi: number;
  amortized: number;
}

/** Potential of a dynamic array: |2 size - cap|. Zero when exactly half full, cap when full or empty. */
export const daPhi = (size: number, cap: number) => Math.abs(2 * size - cap);

/** Runs push (+) and pop (-) on an array that starts with size 0 and capacity 0. A pop on an empty array is skipped. */
export function dynamicArrayTrace(
  ops: ("+" | "-")[],
  rule: ShrinkRule,
): DaStep[] {
  let size = 0,
    cap = 0;
  const out: DaStep[] = [];
  for (const op of ops) {
    const phiBefore = daPhi(size, cap);
    let copies = 0,
      grew = false,
      shrank = false;
    if (op === "+") {
      if (size === cap) {
        copies = size;
        cap = Math.max(1, 2 * cap);
        grew = true;
      }
      size += 1;
    } else {
      if (size === 0) continue;
      size -= 1;
      if (rule > 0 && cap > 1 && rule * size <= cap) {
        cap /= 2;
        copies = size;
        shrank = true;
      }
    }
    const phi = daPhi(size, cap);
    const actual = 1 + copies;
    out.push({
      op,
      size,
      cap,
      copies,
      grew,
      shrank,
      actual,
      phiBefore,
      phi,
      amortized: actual + phi - phiBefore,
    });
  }
  return out;
}

export const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

export interface CounterStep {
  value: number;
  bits: number[];
  flips: number;
  phi: number;
  amortized: number;
}

/** Increments a k-bit counter n times from 0 (wrapping at 2^k). phi = number of 1 bits. */
export function binaryCounterTrace(n: number, k: number): CounterStep[] {
  const bits = new Array<number>(k).fill(0); // bits[0] = lowest
  const out: CounterStep[] = [];
  let phi = 0;
  for (let t = 0; t < n; t++) {
    let i = 0,
      flips = 0;
    while (i < k && bits[i] === 1) {
      bits[i] = 0;
      i++;
      flips++;
    }
    if (i < k) {
      bits[i] = 1;
      flips++;
    }
    const next = bits.reduce((s, b) => s + b, 0);
    out.push({
      value: bits.reduce((s, b, j) => s + b * 2 ** j, 0),
      bits: [...bits].reverse(),
      flips,
      phi: next,
      amortized: flips + next - phi,
    });
    phi = next;
  }
  return out;
}

/** Multipop stack: ops are push x (number >= 0) or multipop k (encoded as -k). phi = stack size. */
export function multipopTrace(
  ops: number[],
): { actual: number; phi: number; amortized: number }[] {
  let size = 0;
  return ops.map((o) => {
    const before = size;
    let actual: number;
    if (o >= 0) {
      size++;
      actual = 1;
    } else {
      const popped = Math.min(-o, size);
      size -= popped;
      actual = Math.max(1, popped);
    }
    return { actual, phi: size, amortized: actual + size - before };
  });
}

// ---- the two-stack deque (swag-deque.cpp) ------------------------------------------------------------

export type DqOp = "f+" | "b+" | "f-" | "b-";
/** half = the template (move ceil(k/2)); all = the broken rule (move everything). */
export type SplitRule = "half" | "all";

export interface DqStep {
  op: DqOp;
  /** Element labels after the operation; deque = [...L].reverse() then R. */
  L: number[];
  R: number[];
  /** Elements moved by a split (0 when none). */
  moved: number;
  /** Labels moved by the split, and the label pushed or popped. */
  movedLabels: number[];
  label: number;
  actual: number;
  phiBefore: number;
  phi: number;
  amortized: number;
  /** After a split, before the pop (for the step figure). */
  splitL?: number[];
  splitR?: number[];
}

export const dqPhi = (l: number, r: number) => Math.abs(l - r);

/** Same split as SwagDeque::split: `from` keeps its top floor(k/2), `to` gets the rest reversed. */
export function splitStacks(
  from: number[],
  rule: SplitRule,
): { from: number[]; to: number[] } {
  const k = from.length;
  const keep = rule === "half" ? Math.floor(k / 2) : 0;
  return { to: from.slice(0, k - keep).reverse(), from: from.slice(k - keep) };
}

/** Runs the ops; pushes get labels 1, 2, 3, ... A pop on an empty deque is skipped. Actual = 1 + elements moved. */
export function dequeTrace(ops: DqOp[], rule: SplitRule): DqStep[] {
  let L: number[] = [],
    R: number[] = [],
    next = 1;
  const out: DqStep[] = [];
  for (const op of ops) {
    const phiBefore = dqPhi(L.length, R.length);
    let moved = 0,
      movedLabels: number[] = [],
      label: number,
      splitL: number[] | undefined,
      splitR: number[] | undefined;
    if (op === "f+") L = [...L, (label = next++)];
    else if (op === "b+") R = [...R, (label = next++)];
    else {
      if (L.length + R.length === 0) continue;
      if (op === "f-") {
        if (L.length === 0) {
          const s = splitStacks(R, rule);
          moved = R.length;
          movedLabels = s.to;
          L = s.to;
          R = s.from;
          splitL = [...L];
          splitR = [...R];
        }
        label = L[L.length - 1];
        L = L.slice(0, -1);
      } else {
        if (R.length === 0) {
          const s = splitStacks(L, rule);
          moved = L.length;
          movedLabels = s.to;
          R = s.to;
          L = s.from;
          splitL = [...L];
          splitR = [...R];
        }
        label = R[R.length - 1];
        R = R.slice(0, -1);
      }
    }
    const phi = dqPhi(L.length, R.length);
    const actual = 1 + moved;
    out.push({
      op,
      L: [...L],
      R: [...R],
      moved,
      movedLabels,
      label,
      actual,
      phiBefore,
      phi,
      amortized: actual + phi - phiBefore,
      splitL,
      splitR,
    });
  }
  return out;
}

/** The deque in order front to back. */
export const dequeOrder = (L: number[], R: number[]) =>
  [...L].reverse().concat(R);
