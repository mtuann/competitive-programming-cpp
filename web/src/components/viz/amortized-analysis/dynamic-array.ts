/**
 * Dynamic array demo for the array-pointers engine: push (+) and pop (-) on an array that doubles when full and,
 * with shrink rule q > 0, halves when size <= cap / q. Every step shows the buffer, the actual cost, the potential
 * phi = |2 size - cap| and the amortized cost actual + delta phi. The code panel is a model, not a repo file.
 */
import type { Mark } from "../kit/marks";
import type { Lang, Messages, Step } from "../kit/types";
import { lineFinder, randInt, type EngineDemo } from "../kit/stepper/demo";
import type { ApFrame, ApRow } from "../engines/array-pointers/types";
import { daPhi, dynamicArrayTrace, type ShrinkRule } from "./amortized";

export const DA_CODE = `// A model of vector::push_back / pop_back (not a repo file):
// the capacity doubles when full; with rule q > 0 it halves
// when size <= cap / q (q = 4 is safe, q = 2 thrashes).
void push(int x) {
    if (size == cap) {
        cap = max(1, 2 * cap);
        move_to_new_buffer(cap);  // copies size elements
    }
    a[size++] = x;
}
void pop() {
    --size;
    if (q > 0 && cap > 1 && q * size <= cap) {
        cap /= 2;
        move_to_new_buffer(cap);  // copies size elements
    }
}`;

export interface DaInput {
  ops: ("+" | "-")[];
  rule: ShrinkRule;
}

const text = {
  en: {
    buf: "buffer (capacity cap)",
    old: "old buffer, freed",
    op: "operation",
    size: "size",
    cap: "cap",
    actual: "actual cost",
    phi: "Φ = |2·size − cap|",
    am: "amortized",
    tActual: "total actual",
    tAm: "total amortized",
    copied: "copied this step",
    fresh: "written this step",
    free: "free slot",
  },
  vi: {
    buf: "vùng nhớ (sức chứa cap)",
    old: "vùng nhớ cũ, đã giải phóng",
    op: "thao tác",
    size: "size",
    cap: "cap",
    actual: "chi phí thật",
    phi: "Φ = |2·size − cap|",
    am: "khấu hao",
    tActual: "tổng chi phí thật",
    tAm: "tổng khấu hao",
    copied: "được chép ở bước này",
    fresh: "được ghi ở bước này",
    free: "ô trống",
  },
} satisfies Record<Lang, Record<string, string>>;

export function* dynamicArraySteps(
  input: DaInput,
  lang: Lang,
): Generator<Step<ApFrame>> {
  const t = text[lang];
  const line = lineFinder(DA_CODE);
  const L = {
    grow: line("cap = max(1, 2 * cap);"),
    write: line("a[size++] = x;"),
    pop: line("--size;"),
    shrink: line("cap /= 2;"),
  };
  const trace = dynamicArrayTrace(input.ops, input.rule);
  let tActual = 0,
    tAm = 0;
  const frame = (
    size: number,
    cap: number,
    k: number,
    actual: number | string,
    phi: number,
    am: number | string,
    opts: {
      copied?: number;
      fresh?: number;
      oldCap?: number;
      oldSize?: number;
    } = {},
  ): ApFrame => {
    const marks: Record<number, Mark | undefined> = {};
    const values: (string | number)[] = [];
    for (let i = 0; i < cap; i++) {
      values.push(i < size ? i + 1 : "");
      if (i >= size) marks[i] = "muted";
      else if (opts.fresh === i) marks[i] = "done";
      else if (opts.copied !== undefined && i < opts.copied)
        marks[i] = "active";
    }
    const rows: ApRow[] = [
      { title: t.buf, values, marks, empty: "∅", indexBase: 0 },
    ];
    if (opts.oldCap !== undefined) {
      const ov: (string | number)[] = [];
      const om: Record<number, Mark | undefined> = {};
      for (let i = 0; i < opts.oldCap; i++) {
        ov.push(i < (opts.oldSize ?? 0) ? i + 1 : "");
        om[i] = "muted";
      }
      rows.push({
        title: t.old,
        values: ov,
        marks: om,
        empty: "∅",
        indexBase: null,
      });
    }
    return {
      rows,
      stats: [
        { label: t.op, value: `${k}/${input.ops.length}` },
        { label: t.size, value: size },
        { label: t.cap, value: cap },
        { label: t.actual, value: actual },
        { label: t.phi, value: phi },
        {
          label: t.am,
          value: am,
          mark: typeof am === "number" && am > 3 ? "bad" : undefined,
        },
        { label: t.tActual, value: tActual },
        { label: t.tAm, value: tAm },
      ],
      legend: [
        { mark: "active", label: t.copied },
        { mark: "done", label: t.fresh },
        { mark: "muted", label: t.free },
      ],
    };
  };
  yield {
    state: frame(0, 0, 0, "–", 0, "–"),
    line: 1,
    msg: "init",
    vars: { size: 0, cap: 0 },
    args: { m: trace.length, q: input.rule },
  };
  let prevCap = 0,
    prevSize = 0;
  for (const [idx, s] of trace.entries()) {
    tActual += s.actual;
    tAm += s.amortized;
    const k = idx + 1;
    const args = {
      k,
      actual: s.actual,
      copies: s.copies,
      before: s.phiBefore,
      phi: s.phi,
      am: s.amortized,
      size: s.size,
      cap: s.cap,
      old: prevCap,
      ta: tActual,
      tm: tAm,
    };
    const vars = { size: s.size, cap: s.cap };
    let step: Step<ApFrame>;
    if (s.op === "+" && s.grew)
      step = {
        state: frame(s.size, s.cap, k, s.actual, s.phi, s.amortized, {
          copied: s.copies,
          fresh: s.size - 1,
          oldCap: prevCap,
          oldSize: prevSize,
        }),
        line: L.grow,
        msg: "grow",
        vars,
        args,
      };
    else if (s.op === "+")
      step = {
        state: frame(s.size, s.cap, k, s.actual, s.phi, s.amortized, {
          fresh: s.size - 1,
        }),
        line: L.write,
        msg: "push",
        vars,
        args,
      };
    else if (s.shrank)
      step = {
        state: frame(s.size, s.cap, k, s.actual, s.phi, s.amortized, {
          copied: s.copies,
          oldCap: prevCap,
          oldSize: prevSize,
        }),
        line: L.shrink,
        msg: s.amortized > 3 ? "shrinkBad" : "shrink",
        vars,
        args,
      };
    else
      step = {
        state: frame(s.size, s.cap, k, s.actual, s.phi, s.amortized),
        line: L.pop,
        msg: "pop",
        vars,
        args,
      };
    prevCap = s.cap;
    prevSize = s.size;
    yield step;
  }
  const end = trace.length ? trace[trace.length - 1] : { size: 0, cap: 0 };
  const phiEnd = daPhi(end.size, end.cap);
  yield {
    state: frame(end.size, end.cap, trace.length, "–", phiEnd, "–"),
    line: 1,
    msg: "done",
    vars: { size: end.size, cap: end.cap },
    args: {
      m: trace.length,
      ta: tActual,
      tm: tAm,
      phi: phiEnd,
      bound: 3 * trace.length,
    },
  };
}

export const daMessages: Messages = {
  en: {
    init: "An empty array (size 0, cap 0) and {m} operations, shrink rule q = {q} (0 = never shrink). Watch the actual cost, Φ and the amortized cost = actual + ΔΦ.",
    grow: "Operation {k}, push: the array was full, so cap {old} → {cap}; {copies} elements are copied, then the new one is written. Actual {actual}, Φ {before} → {phi}, amortized {actual} + ({phi} − {before}) = {am}.",
    push: "Operation {k}, push: there is room, write one element. Actual 1, Φ {before} → {phi}, amortized {am}.",
    pop: "Operation {k}, pop: size {size}, no resize. Actual 1, Φ {before} → {phi}, amortized {am}.",
    shrink:
      "Operation {k}, pop: size {size} fell to the rule, so cap {old} → {cap}; {copies} elements are copied. Actual {actual}, Φ {before} → {phi}, amortized {am}: the potential saved since the last resize pays for it.",
    shrinkBad:
      "Operation {k}, pop: cap {old} → {cap} right after a growth, copying {copies} elements. Actual {actual}, Φ {before} → {phi}, amortized {am}: Φ went UP, nothing pays for this copy. This rule thrashes.",
    done: "Done: {m} operations cost {ta} in total; the amortized costs add up to {tm} = {ta} + Φ_end ({phi}). With q = 0 or 4 every amortized cost is at most 3, so the total is at most {bound}.",
  },
  vi: {
    init: "Một mảng rỗng (size 0, cap 0) và {m} thao tác, quy tắc co q = {q} (0 = không bao giờ co). Theo dõi chi phí thật, Φ và chi phí khấu hao = chi phí thật + ΔΦ.",
    grow: "Thao tác {k}, push: mảng đã đầy nên cap {old} → {cap}; chép {copies} phần tử rồi ghi phần tử mới. Chi phí thật {actual}, Φ {before} → {phi}, khấu hao {actual} + ({phi} − {before}) = {am}.",
    push: "Thao tác {k}, push: còn chỗ, ghi một phần tử. Chi phí thật 1, Φ {before} → {phi}, khấu hao {am}.",
    pop: "Thao tác {k}, pop: size {size}, không đổi kích thước. Chi phí thật 1, Φ {before} → {phi}, khấu hao {am}.",
    shrink:
      "Thao tác {k}, pop: size {size} chạm ngưỡng của quy tắc nên cap {old} → {cap}; chép {copies} phần tử. Chi phí thật {actual}, Φ {before} → {phi}, khấu hao {am}: hàm thế tích lũy từ lần đổi kích thước trước trả cho việc chép.",
    shrinkBad:
      "Thao tác {k}, pop: cap {old} → {cap} ngay sau một lần nới, chép {copies} phần tử. Chi phí thật {actual}, Φ {before} → {phi}, khấu hao {am}: Φ TĂNG, không gì trả cho lần chép này. Quy tắc này dao động liên tục.",
    done: "Xong: {m} thao tác tốn tổng cộng {ta}; tổng khấu hao là {tm} = {ta} + Φ_cuối ({phi}). Với q = 0 hoặc 4, mỗi chi phí khấu hao không quá 3, nên tổng không quá {bound}.",
  },
};

export const DA_EXAMPLE: DaInput = {
  ops: [..."+++++++++-------"] as ("+" | "-")[],
  rule: 4,
};

const errors: Messages = {
  en: {
    empty: "Enter at least one operation.",
    ops: "Use only + (push) and - (pop), at most 24 operations.",
    rule: "The rule q must be 0, 2 or 4.",
  },
  vi: {
    empty: "Nhập ít nhất một thao tác.",
    ops: "Chỉ dùng + (push) và - (pop), tối đa 24 thao tác.",
    rule: "Quy tắc q phải là 0, 2 hoặc 4.",
  },
};

export const dynamicArrayDemo: EngineDemo<DaInput, ApFrame> = {
  id: "amortized-dynamic-array",
  code: DA_CODE,
  messages: daMessages,
  errors,
  fields: [
    {
      key: "ops",
      label: { en: "Operations", vi: "Các thao tác" },
      hint: {
        en: "+ push, - pop, up to 24",
        vi: "+ là push, - là pop, tối đa 24",
      },
    },
    {
      key: "q",
      label: { en: "Shrink rule q", vi: "Quy tắc co q" },
      hint: { en: "0, 2 or 4", vi: "0, 2 hoặc 4" },
      size: "narrow",
    },
  ],
  example: DA_EXAMPLE,
  random: (rnd) => {
    const n = randInt(rnd, 6, 20);
    const ops: ("+" | "-")[] = [];
    let size = 0;
    for (let i = 0; i < n; i++) {
      const op = size > 0 && rnd() < 0.4 ? "-" : "+";
      size += op === "+" ? 1 : -1;
      ops.push(op);
    }
    const rules: ShrinkRule[] = [0, 2, 4];
    return { ops, rule: rules[randInt(rnd, 0, 2)] };
  },
  format: (x) => ({ ops: x.ops.join(" "), q: String(x.rule) }),
  parse: (raw) => {
    const s = (raw.ops ?? "").replace(/[\s,]+/g, "");
    if (s.length === 0) return { ok: false, error: "empty" };
    if (!/^[+-]+$/.test(s) || s.length > 24) return { ok: false, error: "ops" };
    const q = (raw.q ?? "").trim();
    if (!["0", "2", "4"].includes(q)) return { ok: false, error: "rule" };
    return {
      ok: true,
      value: { ops: [...s] as ("+" | "-")[], rule: Number(q) as ShrinkRule },
    };
  },
  run: (x, lang) => dynamicArraySteps(x, lang),
};
