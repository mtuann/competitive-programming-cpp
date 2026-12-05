// Stress test: colex unrank matches the masks of popcount k in increasing numeric order and rank inverts it;
// code_length agrees with the smallest K that a brute-force antichain search allows (Sperner, n <= 4 exhaustive);
// LYM holds on random antichains; CEOI 2014 Question round-trips on every pair for small N and on all
// 920 * 919 pairs for N = 920 with max h = 12.
#define main template_demo_main
#include "sperner-codes.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    build_binomials();

    // 1. unrank / rank against enumeration of masks in numeric order, K <= 16, every k.
    for (int K = 0; K <= 16; ++K)
        for (int k = 0; k <= K; ++k) {
            long long r = 0;
            for (long long m = 0; m < (1LL << K); ++m) {
                if (__builtin_popcountll(m) != k) continue;
                assert(unrank_colex(r, k) == m);
                assert(rank_colex(m) == r);
                ++r;
            }
            assert(r == C[K][k]);
        }
    // large K spot checks: the last k-subset of 62 is the top k bits
    for (int k = 1; k <= 31; ++k) {
        long long top = 0;
        for (int b = 62 - k; b < 62; ++b) top |= 1LL << b;
        assert(unrank_colex(C[62][k] - 1, k) == top);
        assert(rank_colex(top) == C[62][k] - 1);
    }

    // 2. Sperner by brute force: the largest antichain in the subsets of {0..n-1}, n <= 4 (all 2^(2^n) families).
    for (int n = 0; n <= 4; ++n) {
        int S = 1 << n, best = 0;
        for (long long fam = 0; fam < (1LL << S); ++fam) {
            int sz = __builtin_popcountll(fam);
            if (sz <= best) continue;
            bool ok = true;
            for (int a = 0; a < S && ok; ++a)
                if (fam >> a & 1)
                    for (int b = 0; b < S && ok; ++b)
                        if (a != b && (fam >> b & 1) && (a & b) == a) ok = false;  // a subset of b
            if (ok) best = sz;
        }
        assert(best == C[n][n / 2]);
    }

    // 3. LYM on random antichains (greedy random families in n = 10): sum 1 / C(n, |A|) <= 1.
    mt19937 rng(2014);
    for (int round = 0; round < 300; ++round) {
        const int n = 10;
        vector<int> fam;
        for (int t = 0; t < 400; ++t) {
            int a = (int)(rng() % (1u << n));
            bool ok = true;
            for (int b : fam)
                if ((a & b) == a || (a & b) == b) { ok = false; break; }
            if (ok) fam.push_back(a);
        }
        double lym = 0;
        for (int a : fam) lym += 1.0 / (double)C[n][__builtin_popcount(a)];
        assert(lym <= 1 + 1e-9);
        assert((long long)fam.size() <= C[n][n / 2]);
    }

    // 4. code_length: least K with C(K, K/2) >= N, and C(K-1, (K-1)/2) < N.
    for (long long N = 1; N <= 100000; ++N) {
        int K = code_length(N);
        assert(C[K][K / 2] >= N);
        assert(K == 0 || C[K - 1][(K - 1) / 2] < N);
    }
    assert(code_length(920) == 12 && code_length(924) == 12 && code_length(925) == 13);

    // 5. CEOI 2014 Question: every ordered pair for N <= 60, and all pairs for N = 920.
    auto check_all = [&](int N) {
        SpernerCode sc(N);
        vector<long long> code(N + 1);
        for (int i = 1; i <= N; ++i) {
            code[i] = sc.code(i);
            assert(__builtin_popcountll(code[i]) == sc.k);
            assert(code[i] >> sc.K == 0);
        }
        int maxh = 0;
        for (int x = 1; x <= N; ++x)
            for (int y = 1; y <= N; ++y) {
                if (x == y) continue;
                int h = sc.shout(x, y);
                assert(1 <= h && h <= sc.K);
                assert(sc.answer(x, h) == true);
                assert(sc.answer(y, h) == false);
                maxh = max(maxh, h);
            }
        return maxh;
    };
    for (int N = 2; N <= 60; ++N) assert(check_all(N) <= code_length(N));
    assert(check_all(920) == 12);

    cout << "sperner-codes: all tests passed\n";
}
