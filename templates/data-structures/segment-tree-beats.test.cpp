// Stress test: SegTreeBeats (1-based [1, n]) vs a plain array on random chmin / chmax / add / sum / max / min,
// with the whole tree checked after every update: each node equals the pull of its children after the node's
// pending add and caps are applied to them (strict second extrema, counts, sums, the one/two-value cases).
// Then a timing guard: whole-array clamps on equal values must stop at the root.
#define main template_demo_main
#include "segment-tree-beats.cpp"
#undef main

#include <cassert>
#include <chrono>
#include <random>

using Node = SegTreeBeats::Node;
static const long long NEG = SegTreeBeats::NEG, POS = SegTreeBeats::POS;

static Node merge(const Node &a, const Node &b) {
    Node c;
    c.sum = a.sum + b.sum;
    if (a.max1 == b.max1) c.max1 = a.max1, c.maxc = a.maxc + b.maxc, c.max2 = max(a.max2, b.max2);
    else if (a.max1 > b.max1) c.max1 = a.max1, c.maxc = a.maxc, c.max2 = max(a.max2, b.max1);
    else c.max1 = b.max1, c.maxc = b.maxc, c.max2 = max(a.max1, b.max2);
    if (a.min1 == b.min1) c.min1 = a.min1, c.minc = a.minc + b.minc, c.min2 = min(a.min2, b.min2);
    else if (a.min1 < b.min1) c.min1 = a.min1, c.minc = a.minc, c.min2 = min(a.min2, b.min1);
    else c.min1 = b.min1, c.minc = b.minc, c.min2 = min(a.min1, b.min2);
    return c;
}

// The true values of a child of a parent with pending add `add` and caps [lo, hi], computed from scratch.
static vector<long long> values_of(const SegTreeBeats &st, int v, int tl, int tr, long long add, long long lo, long long hi) {
    if (tl == tr) return {min(hi, max(lo, st.t[v].max1 + add))};
    const Node &c = st.t[v];
    long long a2 = add + c.add;
    int tm = (tl + tr) / 2;
    // children see this node's own pending add first, then its caps, then the caps from above; clamping to
    // [a, b] and then to [lo, hi] is clamping to [clamp(a), clamp(b)] (also when the two intervals are disjoint)
    auto clamp_to = [&](long long y) { return min(hi, max(lo, y)); };
    long long nlo = clamp_to(c.min1 + add), nhi = clamp_to(c.max1 + add);
    auto L = values_of(st, 2 * v, tl, tm, a2, nlo, nhi), R = values_of(st, 2 * v + 1, tm + 1, tr, a2, nlo, nhi);
    L.insert(L.end(), R.begin(), R.end());
    return L;
}

static Node summary(const vector<long long> &vals) {
    Node c;
    for (long long x : vals) {
        Node leaf;
        leaf.sum = leaf.max1 = leaf.min1 = x, leaf.max2 = NEG, leaf.min2 = POS, leaf.maxc = leaf.minc = 1;
        c = c.maxc == 0 ? leaf : merge(c, leaf);
    }
    return c;
}

// Every node's stored summary must be the exact summary of its range before the ancestors' pending work.
static void check(const SegTreeBeats &st, int v, int tl, int tr) {
    const Node &c = st.t[v];
    Node want = summary(values_of(st, v, tl, tr, 0, NEG, POS));
    assert(c.sum == want.sum && c.max1 == want.max1 && c.max2 == want.max2 && c.maxc == want.maxc);
    assert(c.min1 == want.min1 && c.min2 == want.min2 && c.minc == want.minc);
    if (tl == tr) return;
    int tm = (tl + tr) / 2;
    check(st, 2 * v, tl, tm);
    check(st, 2 * v + 1, tm + 1, tr);
}

int main() {
    {
        // Library Checker sample (0-based [l, r) converted to 1-based [l + 1, r]).
        SegTreeBeats st(5);
        st.build({0, 1, 2, 3, 4, 5});
        assert(st.range_sum(1, 5) == 15);
        st.range_add(3, 4, 100);
        assert(st.range_sum(1, 3) == 106);
        st.range_chmin(2, 3, 10);
        assert(st.range_sum(3, 5) == 119);
        st.range_chmax(3, 5, 20);
        assert(st.range_sum(1, 5) == 147);
        assert(st.range_max(1, 5) == 104 && st.range_min(1, 5) == 1);
    }
    {
        // two distinct values: a chmin must also move min2 (and a chmax max2)
        SegTreeBeats st(2);
        st.build({0, 3, 7});
        st.range_chmin(1, 2, 5);  // 3 5
        assert(st.t[1].min2 == 5 && st.range_sum(1, 2) == 8);
        st.range_chmax(1, 2, 4);  // 4 5
        assert(st.t[1].max2 == 4 && st.range_sum(1, 2) == 9 && st.range_min(1, 2) == 4);
        st.range_chmin(1, 2, 4);  // 4 4: one value
        assert(st.t[1].max1 == 4 && st.t[1].min1 == 4 && st.t[1].maxc == 2 && st.t[1].max2 == NEG);
    }
    mt19937_64 rng(20261203);
    for (int round = 0; round < 500; ++round) {
        int n = 1 + rng() % 24;
        long long span = round % 3 == 0 ? 3 : round % 3 == 1 ? 40 : 1000000000000LL;
        auto val = [&]() { return (long long)(rng() % (2 * span + 1)) - span; };
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = val();
        SegTreeBeats st(n);
        st.build(a);
        check(st, 1, 1, n);
        for (int op = 0; op < 50; ++op) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            int kind = rng() % 6;
            long long x = val();
            if (kind <= 2) {
                for (int i = l; i <= r; ++i) a[i] = kind == 0 ? min(a[i], x) : kind == 1 ? max(a[i], x) : a[i] + x / 4;
                if (kind == 0) st.range_chmin(l, r, x);
                else if (kind == 1) st.range_chmax(l, r, x);
                else st.range_add(l, r, x / 4);
                check(st, 1, 1, n);
            } else {
                long long s = 0, mx = NEG, mn = POS;
                for (int i = l; i <= r; ++i) s += a[i], mx = max(mx, a[i]), mn = min(mn, a[i]);
                long long got = kind == 3 ? st.range_sum(l, r) : kind == 4 ? st.range_max(l, r) : st.range_min(l, r);
                assert(got == (kind == 3 ? s : kind == 4 ? mx : mn));
            }
        }
    }
    {
        // Timing guard: on 2^17 equal values every whole-array clamp and add must stop at the root
        // (a non-strict second maximum / minimum makes each one O(n)).
        int n = 1 << 17;
        SegTreeBeats st(n);
        st.build(vector<long long>(n + 1, 0));
        auto start = chrono::steady_clock::now();
        for (int k = 0; k < 3000; ++k) {
            st.range_chmax(1, n, k + 2);
            st.range_chmin(1, n, k + 1);
            st.range_add(1, n, -1);
            double sec = chrono::duration<double>(chrono::steady_clock::now() - start).count();
            assert(sec < 5.0 && "clamps on equal values must stop at the root");
        }
        assert(st.range_sum(1, n) == 2999LL * n && st.range_max(1, n) == 2999 && st.range_min(1, n) == 2999);
    }
    cout << "segment-tree-beats: ok\n";
    return 0;
}
