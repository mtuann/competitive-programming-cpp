/**
 * Static figures of the Amortized Analysis page (Matrix props and demo step indices). Every number comes from the
 * models in amortized.ts and is asserted in amortized.test.ts.
 */
import type { Mark } from "../kit/marks";
import type { Lang } from "../kit/types";
import {
  binaryCounterTrace,
  dynamicArrayTrace,
  sum,
  type ShrinkRule,
} from "./amortized";
import { DA_EXAMPLE, dynamicArraySteps } from "./dynamic-array";
import { DQ_EXAMPLE, dequeSteps } from "./deque-split";
import { collect } from "../kit/types";

const T = {
  en: {
    op: "push #",
    size: "size",
    cap: "cap",
    actual: "actual cost",
    phi: "Φ = 2·size − cap",
    am: "amortized",
    ovCaption:
      "12 pushes into an empty dynamic array. Highlighted columns copy the whole array; the amortized cost is 3 every time (2 for the first push): the copies are paid by the potential saved since the last growth.",
    inc: "increment",
    value: "value",
    bits: "bits b3 b2 b1 b0",
    flips: "bits flipped",
    ones: "Φ = number of 1s",
    ctCaption:
      "Eight increments of a binary counter from 0: 15 flips in total, less than 2 · 8. Every amortized cost is exactly 2.",
    ops: "operation",
    thCaption: (q: number) =>
      `After 8 pushes (cap 8), the operations + − + − + − with shrink rule q = ${q}: the actual cost of each.`,
  },
  vi: {
    op: "push thứ",
    size: "size",
    cap: "cap",
    actual: "chi phí thật",
    phi: "Φ = 2·size − cap",
    am: "khấu hao",
    ovCaption:
      "12 lần push vào một mảng động rỗng. Các cột tô màu chép cả mảng; chi phí khấu hao luôn là 3 (lần push đầu là 2): việc chép được trả bằng hàm thế tích lũy từ lần nới trước.",
    inc: "lần tăng",
    value: "giá trị",
    bits: "các bit b3 b2 b1 b0",
    flips: "số bit lật",
    ones: "Φ = số bit 1",
    ctCaption:
      "Tám lần tăng một bộ đếm nhị phân từ 0: tổng cộng 15 lần lật bit, ít hơn 2 · 8. Mọi chi phí khấu hao đều đúng bằng 2.",
    ops: "thao tác",
    thCaption: (q: number) =>
      `Sau 8 lần push (cap 8), dãy thao tác + − + − + − với quy tắc co q = ${q}: chi phí thật của từng thao tác.`,
  },
};

export const OVERVIEW_PUSHES = 12;

/** Overview: 12 pushes, one column per push; rows size, cap, actual, phi, amortized. */
export function overview(lang: Lang) {
  const t = T[lang];
  const tr = dynamicArrayTrace(new Array(OVERVIEW_PUSHES).fill("+"), 0);
  const colMarks: Record<number, Mark | undefined> = {};
  tr.forEach((s, i) => {
    if (s.grew && s.copies > 0) colMarks[i] = "active";
  });
  return {
    m: {
      rows: [
        tr.map((s) => s.size),
        tr.map((s) => s.cap),
        tr.map((s) => s.actual),
        tr.map((s) => s.phi),
        tr.map((s) => s.amortized),
      ],
      rowHeaders: [t.size, t.cap, t.actual, t.phi, t.am],
      colHeaders: tr.map((_, i) => i + 1),
      colMarks,
      cellWidth: 30,
      minScale: 0.6,
      caption: t.ovCaption,
    },
    totals: {
      actual: sum(tr.map((s) => s.actual)),
      amortized: sum(tr.map((s) => s.amortized)),
      phiEnd: tr[tr.length - 1].phi,
      copies: sum(tr.map((s) => s.copies)),
    },
  };
}

/** Binary counter: 8 increments of a 4-bit counter. */
export function counterFigure(lang: Lang) {
  const t = T[lang];
  const tr = binaryCounterTrace(8, 4);
  const rowMarks: Record<number, Mark | undefined> = {};
  tr.forEach((s, i) => {
    if (s.flips >= 3) rowMarks[i] = "active";
  });
  return {
    m: {
      rows: tr.map((s) => [
        s.value,
        s.bits.join(" "),
        s.flips,
        s.phi,
        s.amortized,
      ]),
      rowHeaders: tr.map((_, i) => i + 1),
      colHeaders: [t.value, t.bits, t.flips, t.ones, t.am],
      rowMarks,
      cellWidth: 86,
      minScale: 0.7,
      caption: t.ctCaption,
    },
    totalFlips: sum(tr.map((s) => s.flips)),
  };
}

/** Thrashing: 8 pushes, then + - + - + -; the actual costs of the last 6 operations for rule q. */
export function thrashFigure(lang: Lang, rule: ShrinkRule) {
  const t = T[lang];
  const ops = [..."++++++++", ..."+-+-+-"] as ("+" | "-")[];
  const tr = dynamicArrayTrace(ops, rule).slice(8);
  const colMarks: Record<number, Mark | undefined> = {};
  tr.forEach((s, i) => {
    if (s.copies > 0) colMarks[i] = "bad";
  });
  return {
    m: {
      rows: [
        tr.map((s) => s.cap),
        tr.map((s) => s.actual),
        tr.map((s) => s.amortized),
      ],
      rowHeaders: [t.cap, t.actual, t.am],
      colHeaders: ["+", "−", "+", "−", "+", "−"],
      colMarks,
      cellWidth: 36,
      caption: t.thCaption(rule),
    },
    total: sum(tr.map((s) => s.actual)),
  };
}

/** Step indices of the demos picked as figures (looked up by message, so template edits do not move them). */
export function stepIndex() {
  const da = collect(dynamicArraySteps(DA_EXAMPLE, "en"));
  const dq = collect(dequeSteps(DQ_EXAMPLE, "en"));
  const nth = (steps: { msg: string }[], msg: string, k = 0) =>
    steps.map((s, i) => (s.msg === msg ? i : -1)).filter((i) => i >= 0)[k];
  return {
    daGrow8: nth(da, "grow", 3), // push 5: cap 4 -> 8
    daGrow16: nth(da, "grow", 4), // push 9: cap 8 -> 16
    daShrink: nth(da, "shrink", 0),
    daDone: da.length - 1,
    dqSplit: nth(dq, "split", 0),
    dqPopAfter: nth(dq, "popAfter", 0),
    dqDone: dq.length - 1,
  };
}
