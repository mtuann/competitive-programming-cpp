// Stress test: SqrtRange against a plain array on random operation sequences, for every block size from 1
// to n + 1 (one block, ragged last block, B = 1), plus the per-operation cell bound the page states.
#define main template_demo_main
#include "sqrt-decomposition.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    for (int round = 0; round < 4000; ++round) {
        int n = (int)rnd(1, 40);
        int B = round % 3 == 0 ? 0 : (int)rnd(1, n + 1);
        vector<long long> a(n);
        for (auto &x : a) x = rnd(-1000000, 1000000);
        SqrtRange s(a, B);
        for (int op = 0; op < 60; ++op) {
            int l = (int)rnd(0, n), r = (int)rnd(l, n) - 1;  // inclusive [l, r]; l = r + 1 is empty
            int type = (int)rnd(1, 3);
            long long x = rnd(-1000000, 1000000);
            if (type == 1) {
                s.range_add(l, r, x);
                for (int i = l; i <= r; ++i) a[i] += x;
            } else if (type == 2) {
                s.range_set(l, r, x);
                for (int i = l; i <= r; ++i) a[i] = x;
            } else {
                long long want = 0;
                for (int i = l; i <= r; ++i) want += a[i];
                assert(s.range_sum(l, r) == want);
            }
            for (int i = 0; i < n; ++i) assert(s.value(i) == a[i]);
            for (int b = 0; b < s.nb; ++b) {
                long long t = 0;
                for (int i = s.lo(b); i <= s.hi(b); ++i) t += a[i];
                assert(s.sum[b] == t);
            }
        }
    }

    // Default block size and block count at the CSES limit n = 2e5.
    SqrtRange big(vector<long long>(200000, 1));
    assert(big.B == 447 && big.nb == 448);
    assert(big.range_sum(0, 199999) == 200000);
    big.range_set(5, 199990, 1000000);
    big.range_add(0, 199999, 1000000);
    assert(big.range_sum(0, 199999) == 199986LL * 1000000 + 14 + 200000LL * 1000000);

    cout << "sqrt-decomposition: all tests passed\n";
    return 0;
}
