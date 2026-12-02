// Stress test: first_true against a linear scan on random monotone predicates (and its call bound), the
// k-th zero search against an in-process judge with a 20-query budget, and an adaptive judge for "guess the
// number" showing that ceil(log2 n) questions are needed: the bound is tight.
#define main template_demo_main
#include "interactive-binary-search.cpp"
#undef main

#include <cassert>
#include <random>
#include <vector>

static int ceil_log2(long long x) { int c = 0; while ((1LL << c) < x) ++c; return c; }

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    // 1. first_true on random thresholds in (l, r]: right answer, at most ceil(log2(r - l)) calls, never on l or r.
    for (int round = 0; round < 20000; ++round) {
        int l = (int)rnd(-50, 50), r = l + 1 + (int)rnd(0, 300);
        int threshold = (int)rnd(l + 1, r);
        int calls = 0;
        int got = first_true(l, r, [&](int m) { ++calls; assert(l < m && m < r); return m >= threshold; });
        assert(got == threshold);
        assert(calls <= ceil_log2(r - l));
    }

    // 2. CF 1520F1 against an in-process judge: hidden 0/1 array, sum queries, budget 20.
    for (int round = 0; round < 3000; ++round) {
        int n = round % 10 == 0 ? 200000 : (int)rnd(1, 40);
        vector<int> a(n + 1), pre(n + 1, 0);
        int density = (int)rnd(0, 4);  // 0: almost all zeros ... 4: almost all ones
        for (int i = 1; i <= n; ++i) a[i] = (int)rnd(0, 3) < density ? 1 : 0, pre[i] = pre[i - 1] + a[i];
        int zeros = n - pre[n];
        if (zeros == 0) a[n] = 0, pre[n] -= 1, zeros = 1;
        int k = (int)rnd(1, zeros);
        int queries = 0;
        auto judge = [&](int l, int r) { ++queries; assert(1 <= l && l <= r && r <= n); return pre[r] - pre[l - 1]; };
        int got = first_true(0, n, [&](int m) { return m - judge(1, m) >= k; });
        int want = 0;
        for (int i = 1, seen = 0; i <= n; ++i) if (a[i] == 0 && ++seen == k) { want = i; break; }
        assert(got == want);
        assert(queries <= ceil_log2(n) && queries <= 20);
    }
    assert(ceil_log2(200000) == 18);

    // 3. Adaptive judge for "guess x in [1, n]; is x <= m?": it keeps the larger half of the candidates
    //    consistent with every reply, so any strategy needs ceil(log2 n) questions; binary search uses exactly that.
    for (int n = 1; n <= 2000; ++n) {
        int clo = 1, chi = n, questions = 0;
        auto adaptive = [&](int m) {  // reply to "x <= m?" keeping the larger consistent half
            ++questions;
            int yes = max(0, min(chi, m) - clo + 1), no = (chi - clo + 1) - yes;
            if (yes >= no) { chi = min(chi, m); return true; }
            clo = max(clo, m + 1);
            return false;
        };
        int got = first_true(0, n, adaptive);
        assert(clo == chi && got == clo);  // the judge was forced to a single candidate
        assert(questions == ceil_log2(n));
    }

    cout << "interactive-binary-search: all tests passed\n";
    return 0;
}
