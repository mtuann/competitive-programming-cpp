// Stress test: det_mod against the permutation (Leibniz) formula, rank_mod against counting the
// solutions of A x = 0 by brute force (rank = m - log_p #solutions), inverse_mod by A * inv = I and
// "singular iff det = 0", lup_decompose by P A = L U and lup_solve by substitution.
#define main template_demo_main
#include "linear-algebra-mod-prime.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

static mt19937_64 rng(4242);

static Mat rnd(int n, int m, long long p, int zero_pct) {
    Mat a(n, vector<long long>(m));
    for (auto& r : a)
        for (auto& v : r) v = ((int)(rng() % 100) < zero_pct) ? 0 : rng() % p;
    return a;
}

static long long leibniz(const Mat& a, long long p) {
    const int n = (int)a.size();
    vector<int> perm(n);
    for (int i = 0; i < n; ++i) perm[i] = i;
    long long total = 0;
    do {
        int inversions = 0;
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j) inversions += perm[i] > perm[j];
        long long t = 1;
        for (int i = 0; i < n; ++i) t = t * a[i][perm[i]] % p;
        total = (total + (inversions % 2 ? p - t : t)) % p;
    } while (next_permutation(perm.begin(), perm.end()));
    return total;
}

static int brute_rank(const Mat& a, long long p) {
    const int n = (int)a.size(), m = (int)a[0].size();
    vector<long long> x(m, 0);
    long long cnt = 0;
    while (true) {
        bool ok = true;
        for (int i = 0; i < n && ok; ++i) {
            long long s = 0;
            for (int j = 0; j < m; ++j) s = (s + a[i][j] * x[j]) % p;
            ok = s == 0;
        }
        cnt += ok;
        int k = 0;
        while (k < m && ++x[k] == p) x[k++] = 0;
        if (k == m) break;
    }
    int nullity = 0;
    while (cnt > 1) cnt /= p, ++nullity;
    return m - nullity;
}

static Mat mul(const Mat& a, const Mat& b, long long p) {
    Mat c(a.size(), vector<long long>(b[0].size(), 0));
    for (size_t i = 0; i < a.size(); ++i)
        for (size_t k = 0; k < b.size(); ++k)
            for (size_t j = 0; j < b[0].size(); ++j) c[i][j] = (c[i][j] + a[i][k] * b[k][j]) % p;
    return c;
}

int main() {
    const long long BIG = 998244353;
    assert(det_mod({{3, 1, 4}, {1, 5, 9}, {2, 6, 5}}, BIG) == BIG - 90);
    assert(det_mod({{0, 1}, {1, 0}}, BIG) == BIG - 1);  // one swap: det = -1
    const long long primes[] = {2, 3, 5, 7, 998244353};
    for (int it = 0; it < 3000; ++it) {
        long long p = primes[rng() % 5];
        int n = 1 + rng() % 5;
        Mat a = rnd(n, n, p, it % 3 == 0 ? 50 : 10);
        if (n >= 2 && it % 5 == 0) a[n - 1] = a[0];  // singular
        long long d = det_mod(a, p);
        assert(d == leibniz(a, p));
        Mat inv;
        bool ok = inverse_mod(a, p, inv);
        assert(ok == (d != 0));
        if (ok) {
            Mat id = mul(a, inv, p);
            for (int i = 0; i < n; ++i)
                for (int j = 0; j < n; ++j) assert(id[i][j] == (i == j ? 1 : 0));
        }
        LUP f = lup_decompose(a, p);
        assert(f.ok == (d != 0));
        if (f.ok) {
            Mat L(n, vector<long long>(n, 0)), U(n, vector<long long>(n, 0)), PA(n);
            for (int i = 0; i < n; ++i) {
                PA[i] = a[f.perm[i]];
                for (int j = 0; j < n; ++j) {
                    if (j < i) L[i][j] = f.lu[i][j];
                    else U[i][j] = f.lu[i][j];
                }
                L[i][i] = 1;
            }
            assert(mul(L, U, p) == PA);
            vector<long long> b(n);
            for (auto& v : b) v = rng() % p;
            vector<long long> x = lup_solve(f, b, p);
            for (int i = 0; i < n; ++i) {
                long long s = 0;
                for (int j = 0; j < n; ++j) s = (s + a[i][j] * x[j]) % p;
                assert(s == b[i]);
            }
        }
    }
    for (int it = 0; it < 1500; ++it) {
        long long p = primes[rng() % 3];
        int n = 1 + rng() % 5, m = 1 + rng() % 5;
        Mat a = rnd(n, m, p, it % 2 ? 60 : 10);
        assert(rank_mod(a, p) == brute_rank(a, p));
    }
    return 0;
}
