// Stress test: mat_mul (i-k-j, one % per 16 products) against mat_mul_naive on random shapes, including
// m = 15, 16, 17, 31, 32, 33 (around the reduction period) and all entries MOD - 1 (largest accumulators);
// min_plus against a brute force with INF entries; bool_mul against the definition.
#define main template_demo_main
#include "matrix-multiplication.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(12345);
static long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
static Mat random_mat(int r, int c, long long lo, long long hi) {
    Mat a(r, vector<long long>(c));
    for (auto& row : a)
        for (auto& x : row) x = rnd(lo, hi);
    return a;
}

int main() {
    // The page's worked example.
    assert((mat_mul({{1, 2, 3}, {4, 5, 6}}, {{7, 8}, {9, 10}, {11, 12}}) == Mat{{58, 64}, {139, 154}}));
    // Library Checker samples.
    assert((mat_mul({{1, 1}, {1, 0}}, {{5, 2}, {3, 1}}) == Mat{{8, 3}, {5, 2}}));
    assert((mat_mul({{1, 2}}, {{3, 4, 5}, {6, 7, 8}}) == Mat{{15, 18, 21}}));
    assert((mat_mul({{123456}}, {{789012}}) == Mat{{123456LL * 789012 % MOD}}));
    // All entries MOD - 1 across the reduction period: the accumulators reach their maximum.
    for (int m : {1, 15, 16, 17, 31, 32, 33, 100}) {
        Mat A(3, vector<long long>(m, MOD - 1)), B(m, vector<long long>(4, MOD - 1));
        assert(mat_mul(A, B) == mat_mul_naive(A, B));
    }
    // Random shapes and values.
    for (int it = 0; it < 400; ++it) {
        int n = rnd(1, 20), m = rnd(1, 40), p = rnd(1, 20);
        long long hi = it % 2 ? MOD - 1 : 9;
        Mat A = random_mat(n, m, 0, hi), B = random_mat(m, p, 0, hi);
        assert(mat_mul(A, B) == mat_mul_naive(A, B));
    }
    // Associativity on random square matrices (the property matrix powers rely on).
    for (int it = 0; it < 50; ++it) {
        int n = rnd(1, 12);
        Mat A = random_mat(n, n, 0, MOD - 1), B = random_mat(n, n, 0, MOD - 1), C = random_mat(n, n, 0, MOD - 1);
        assert(mat_mul(mat_mul(A, B), C) == mat_mul(A, mat_mul(B, C)));
    }
    // min_plus vs brute force, with some INF (missing) entries.
    for (int it = 0; it < 300; ++it) {
        int n = rnd(1, 8), m = rnd(1, 8), p = rnd(1, 8);
        Mat A = random_mat(n, m, 0, 20), B = random_mat(m, p, 0, 20);
        for (auto& r : A)
            for (auto& x : r)
                if (rnd(0, 3) == 0) x = INF;
        for (auto& r : B)
            for (auto& x : r)
                if (rnd(0, 3) == 0) x = INF;
        Mat C = min_plus(A, B);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < p; ++j) {
                long long best = INF;
                for (int k = 0; k < m; ++k)
                    if (A[i][k] < INF && B[k][j] < INF) best = min(best, A[i][k] + B[k][j]);
                assert(C[i][j] == best);
            }
    }
    // bool_mul vs the definition.
    for (int it = 0; it < 200; ++it) {
        int n = rnd(1, 30), m = rnd(1, 30), p = rnd(1, 30);
        vector<bitset<MAXB>> A(n), B(m);
        for (int i = 0; i < n; ++i)
            for (int k = 0; k < m; ++k) A[i][k] = rnd(0, 2) == 0;
        for (int k = 0; k < m; ++k)
            for (int j = 0; j < p; ++j) B[k][j] = rnd(0, 2) == 0;
        auto C = bool_mul(A, B, m);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < p; ++j) {
                bool v = false;
                for (int k = 0; k < m; ++k) v = v || (A[i][k] && B[k][j]);
                assert(C[i][j] == v);
            }
    }
    cout << "matrix-multiplication: all tests passed\n";
    return 0;
}
