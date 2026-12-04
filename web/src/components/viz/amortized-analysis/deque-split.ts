/**
 * Two-stack deque demo for the array-pointers engine: runs split / pop_front / pop_back of
 * templates/data-structures/swag-deque.cpp on labeled elements (the folds are left out: they are rebuilt with the
 * split and cost the same). Shows L and R as brackets over the deque, the elements a split moves, the actual cost
 * 1 + moved, the potential phi = | |L| - |R| | and the amortized cost. Rule "all" is the broken version (move
 * everything), for comparison.
 */
import type { Mark } from "../kit/marks";
import type { Lang, Messages, Step } from "../kit/types";
import template from "../../../../../templates/data-structures/swag-deque.cpp?raw";
import {
  extractBlock,
  lineFinder,
  randInt,
  type EngineDemo,
} from "../kit/stepper/demo";
import type { ApBracket, ApFrame } from "../engines/array-pointers/types";
import { dequeOrder, dequeTrace, type DqOp, type SplitRule } from "./amortized";

export const DQ_CODE = extractBlock(
  template,
  "// `from` is not empty",
  "T fold() const",
);

export interface DqInput {
  ops: DqOp[];
  rule: SplitRule;
}

const text = {
  en: {
    dq: "deque, front → back",
    L: "L (front stack)",
    R: "R (back stack)",
    op: "operation",
    actual: "actual cost",
    phi: "Φ = | |L| − |R| |",
    am: "amortized",
    tActual: "total actual",
    tAm: "total amortized",
    moved: "moved by the split",
    fresh: "pushed this step",
  },
  vi: {
    dq: "deque, đầu → cuối",
    L: "L (ngăn xếp đầu)",
    R: "R (ngăn xếp cuối)",
    op: "thao tác",
    actual: "chi phí thật",
    phi: "Φ = | |L| − |R| |",
    am: "khấu hao",
    tActual: "tổng chi phí thật",
    tAm: "tổng khấu hao",
    moved: "được tách chuyển sang",
    fresh: "vừa được thêm",
  },
} satisfies Record<Lang, Record<string, string>>;

export function* dequeSteps(
  input: DqInput,
  lang: Lang,
): Generator<Step<ApFrame>> {
  const t = text[lang];
  const line = lineFinder(DQ_CODE);
  const LN = {
    split: line("to.assign("),
    popF: line("L.pop_back();"),
    popB: line("R.pop_back();"),
    ifF: line("if (L.empty()) split(R, L);"),
    ifB: line("if (R.empty()) split(L, R);"),
  };
  const trace = dequeTrace(input.ops, input.rule);
  let tActual = 0,
    tAm = 0;
  const frame = (
    L: number[],
    R: number[],
    k: number,
    actual: number | string,
    phi: number,
    am: number | string,
    hi: { moved?: number[]; fresh?: number } = {},
  ): ApFrame => {
    const order = dequeOrder(L, R);
    const marks: Record<number, Mark | undefined> = {};
    order.forEach((v, i) => {
      if (hi.moved?.includes(v)) marks[i] = "active";
      else if (hi.fresh === v) marks[i] = "done";
      else if (i < L.length) marks[i] = "visited";
      else marks[i] = "candidate";
    });
    const brackets: ApBracket[] = [];
    if (L.length)
      brackets.push({ from: 0, to: L.length - 1, label: t.L, mark: "visited" });
    if (R.length)
      brackets.push({
        from: L.length,
        to: order.length - 1,
        label: t.R,
        mark: "candidate",
      });
    return {
      rows: [
        {
          title: t.dq,
          values: order,
          marks,
          brackets,
          indexBase: null,
          empty: "∅",
        },
      ],
      stats: [
        { label: t.op, value: `${k}/${input.ops.length}` },
        { label: "|L|", value: L.length },
        { label: "|R|", value: R.length },
        { label: t.actual, value: actual },
        { label: t.phi, value: phi },
        {
          label: t.am,
          value: am,
          mark: typeof am === "number" && am > 2 ? "bad" : undefined,
        },
        { label: t.tActual, value: tActual },
        { label: t.tAm, value: tAm },
      ],
      legend: [
        { mark: "visited", label: t.L },
        { mark: "candidate", label: t.R },
        { mark: "active", label: t.moved },
        { mark: "done", label: t.fresh },
      ],
    };
  };
  yield {
    state: frame([], [], 0, "–", 0, "–"),
    line: 1,
    msg: "init",
    vars: { L: 0, R: 0 },
    args: { m: trace.length, rule: input.rule },
  };
  for (const [idx, s] of trace.entries()) {
    const k = idx + 1;
    const vars = { L: s.L.length, R: s.R.length };
    const front = s.op === "f-" || s.op === "f+";
    if (s.op === "f+" || s.op === "b+") {
      tActual += s.actual;
      tAm += s.amortized;
      yield {
        state: frame(s.L, s.R, k, s.actual, s.phi, s.amortized, {
          fresh: s.label,
        }),
        line: 1,
        msg: front ? "pushF" : "pushB",
        vars,
        args: {
          k,
          x: s.label,
          before: s.phiBefore,
          phi: s.phi,
          am: s.amortized,
        },
      };
      continue;
    }
    if (s.splitL && s.splitR) {
      const kk = s.moved;
      yield {
        state: frame(
          s.splitL,
          s.splitR,
          k,
          "…",
          Math.abs(s.splitL.length - s.splitR.length),
          "…",
          { moved: s.movedLabels },
        ),
        line: LN.split,
        msg: input.rule === "half" ? "split" : "splitAll",
        vars: { L: s.splitL.length, R: s.splitR.length },
        args: {
          k,
          kk,
          side: front ? "L" : "R",
          other: front ? "R" : "L",
          got: s.movedLabels.length,
          kept: kk - s.movedLabels.length,
        },
      };
    }
    tActual += s.actual;
    tAm += s.amortized;
    yield {
      state: frame(s.L, s.R, k, s.actual, s.phi, s.amortized),
      line: front ? LN.popF : LN.popB,
      msg: s.moved ? (s.amortized > 2 ? "popAfterBad" : "popAfter") : "pop",
      vars,
      args: {
        k,
        x: s.label,
        end:
          lang === "vi" ? (front ? "đầu" : "cuối") : front ? "front" : "back",
        actual: s.actual,
        moved: s.moved,
        before: s.phiBefore,
        phi: s.phi,
        am: s.amortized,
      },
    };
  }
  const last = trace.length ? trace[trace.length - 1] : { L: [], R: [] };
  yield {
    state: frame(
      last.L,
      last.R,
      trace.length,
      "–",
      Math.abs(last.L.length - last.R.length),
      "–",
    ),
    line: 1,
    msg: "done",
    vars: { L: last.L.length, R: last.R.length },
    args: { m: trace.length, ta: tActual, tm: tAm, bound: 2 * trace.length },
  };
}

export const dqMessages: Messages = {
  en: {
    init: 'An empty deque as two stacks L and R, {m} operations, split rule "{rule}". Elements are numbered in push order.',
    pushF:
      "Operation {k}: push {x} at the front (on top of L). Actual 1, Φ {before} → {phi}, amortized {am}.",
    pushB:
      "Operation {k}: push {x} at the back (on top of R). Actual 1, Φ {before} → {phi}, amortized {am}.",
    split:
      "Operation {k}: {side} is empty, so split {other}: its {kk} elements are divided, {got} go to {side} (reversed), {kept} stay. Both folds are rebuilt: {kk} units of work.",
    splitAll:
      'Operation {k}: {side} is empty and the rule is "all": all {kk} elements of {other} move to {side}. The other side is now empty, ready for the next pop there.',
    pop: "Operation {k}: pop {x} from the {end}. Actual 1, Φ {before} → {phi}, amortized {am}.",
    popAfter:
      "Operation {k}: pop {x}. Actual 1 + {moved} = {actual}, but Φ fell {before} → {phi}: amortized {am}. The imbalance built up by the pushes paid for the split.",
    popAfterBad:
      "Operation {k}: pop {x}. Actual 1 + {moved} = {actual}, Φ {before} → {phi}: amortized {am}. Moving everything leaves the stacks as unbalanced as before, so nothing pays.",
    done: "Done: {m} operations cost {ta} in total, amortized {tm} (= actual + Φ_end). With the half split every operation is at most 2 amortized: at most {bound}.",
  },
  vi: {
    init: 'Một deque rỗng gồm hai ngăn xếp L và R, {m} thao tác, quy tắc tách "{rule}". Các phần tử được đánh số theo thứ tự thêm vào.',
    pushF:
      "Thao tác {k}: thêm {x} vào đầu (lên đỉnh L). Chi phí thật 1, Φ {before} → {phi}, khấu hao {am}.",
    pushB:
      "Thao tác {k}: thêm {x} vào cuối (lên đỉnh R). Chi phí thật 1, Φ {before} → {phi}, khấu hao {am}.",
    split:
      "Thao tác {k}: {side} rỗng nên tách {other}: {kk} phần tử được chia đôi, {got} phần tử sang {side} (đảo thứ tự), {kept} phần tử ở lại. Dựng lại cả hai fold: {kk} đơn vị công việc.",
    splitAll:
      'Thao tác {k}: {side} rỗng và quy tắc là "all": cả {kk} phần tử của {other} chuyển sang {side}. Phía kia giờ rỗng, chờ lần pop tiếp theo ở đó.',
    pop: "Thao tác {k}: lấy {x} ra ở {end}. Chi phí thật 1, Φ {before} → {phi}, khấu hao {am}.",
    popAfter:
      "Thao tác {k}: lấy {x} ra. Chi phí thật 1 + {moved} = {actual}, nhưng Φ giảm {before} → {phi}: khấu hao {am}. Độ lệch tích lũy từ các lần thêm đã trả cho lần tách.",
    popAfterBad:
      "Thao tác {k}: lấy {x} ra. Chi phí thật 1 + {moved} = {actual}, Φ {before} → {phi}: khấu hao {am}. Chuyển hết thì hai ngăn xếp vẫn lệch như cũ, nên không gì trả cho việc chuyển.",
    done: "Xong: {m} thao tác tốn tổng cộng {ta}, khấu hao {tm} (= chi phí thật + Φ_cuối). Với cách tách đôi, mỗi thao tác khấu hao không quá 2: tổng không quá {bound}.",
  },
};

export const DQ_EXAMPLE: DqInput = {
  ops: ["b+", "b+", "b+", "b+", "b+", "b+", "f-", "b-", "f-", "b-"],
  rule: "half",
};

const errors: Messages = {
  en: {
    empty: "Enter at least one operation.",
    ops: "Use f+ b+ (push front / back) and f- b- (pop front / back), at most 24.",
    rule: "The rule must be half or all.",
  },
  vi: {
    empty: "Nhập ít nhất một thao tác.",
    ops: "Dùng f+ b+ (thêm vào đầu / cuối) và f- b- (lấy ra ở đầu / cuối), tối đa 24.",
    rule: "Quy tắc phải là half hoặc all.",
  },
};

const OPS: DqOp[] = ["f+", "b+", "f-", "b-"];

export const dequeDemo: EngineDemo<DqInput, ApFrame> = {
  id: "amortized-deque-split",
  code: DQ_CODE,
  messages: dqMessages,
  errors,
  fields: [
    {
      key: "ops",
      label: { en: "Operations", vi: "Các thao tác" },
      hint: { en: "f+ b+ f- b-, up to 24", vi: "f+ b+ f- b-, tối đa 24" },
    },
    {
      key: "rule",
      label: { en: "Split rule", vi: "Quy tắc tách" },
      hint: { en: "half or all", vi: "half hoặc all" },
      size: "narrow",
    },
  ],
  example: DQ_EXAMPLE,
  random: (rnd) => {
    const n = randInt(rnd, 6, 18);
    const ops: DqOp[] = [];
    let size = 0;
    for (let i = 0; i < n; i++) {
      const op =
        size > 0 && rnd() < 0.45
          ? OPS[randInt(rnd, 2, 3)]
          : OPS[randInt(rnd, 0, 1)];
      size += op.endsWith("+") ? 1 : -1;
      ops.push(op);
    }
    return { ops, rule: rnd() < 0.7 ? "half" : "all" };
  },
  format: (x) => ({ ops: x.ops.join(" "), rule: x.rule }),
  parse: (raw) => {
    const tokens = (raw.ops ?? "").split(/[\s,]+/).filter(Boolean);
    if (tokens.length === 0) return { ok: false, error: "empty" };
    if (
      tokens.length > 24 ||
      tokens.some((x) => !(OPS as string[]).includes(x))
    )
      return { ok: false, error: "ops" };
    const rule = (raw.rule ?? "").trim();
    if (rule !== "half" && rule !== "all") return { ok: false, error: "rule" };
    return { ok: true, value: { ops: tokens as DqOp[], rule } };
  },
  run: (x, lang) => dequeSteps(x, lang),
};
