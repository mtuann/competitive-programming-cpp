// Stress test: gauss_mod_prime against brute-force enumeration of all solutions (small primes,
// up to 5 x 4 systems, many zero and dependent rows), then large-prime systems with a planted
// solution (b = A x0) and planted contradictions, checked by substitution.
#define main template_demo_main
#include "gaussian-elimination-mod-prime.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(20261203);

static bool satisfies(const vector<vector<long long>>& a, const vector<long long>& x, long long mod) {
    const int m = (int)a[0].size() - 1;
    for (const auto& r : a) {
        long long s = 0;
        for (int j = 0; j < m; ++j) s = (s + r[j] * x[j]) % mod;
        if (s != r[m]) return false;
    }
    return true;
}

// Number of solutions by trying all mod^m assignments.
static long long count_solutions(const vector<vector<long long>>& a, long long mod) {
    const int m = (int)a[0].size() - 1;
    vector<long long> x(m, 0);
    long long cnt = 0;
    while (true) {
        if (satisfies(a, x, mod)) ++cnt;
        int k = 0;
        while (k < m && ++x[k] == mod) x[k++] = 0;
        if (k == m) break;
    }
    return cnt;
}

int main() {
    // The worked example of the page.
    {
        GaussResult r = gauss_mod_prime({{0, 3, 6, 5}, {2, 1, 4, 3}, {4, 5, 0, 4}}, 7);
        assert(r.status == 2 && r.rank == 2);
        assert((r.x == vector<long long>{3, 4, 0}));
        assert((r.where == vector<int>{0, 1, -1}));
        assert(gauss_mod_prime({{0, 3, 6, 5}, {2, 1, 4, 3}, {4, 5, 0, 5}}, 7).status == 0);
    }
    // Brute force on small primes.
    const long long primes[] = {2, 3, 5, 7};
    for (int it = 0; it < 4000; ++it) {
        long long p = primes[rng() % 4];
        int n = 1 + rng() % 5, m = 1 + rng() % 4;
        vector<vector<long long>> a(n, vector<long long>(m + 1));
        for (auto& r : a)
            for (auto& v : r) v = (rng() % 3 == 0) ? 0 : rng() % p;
        if (n >= 2 && rng() % 3 == 0) {  // a dependent row, sometimes with a wrong right side
            long long f = rng() % p;
            for (int j = 0; j <= m; ++j) a[n - 1][j] = (a[0][j] + f * a[1 % n][j]) % p;
            if (rng() % 2) a[n - 1][m] = (a[n - 1][m] + 1) % p;
        }
        long long cnt = count_solutions(a, p);
        GaussResult r = gauss_mod_prime(a, p);
        if (cnt == 0) {
            assert(r.status == 0);
            continue;
        }
        assert(r.status != 0 && satisfies(a, r.x, p));
        long long expect = 1;
        for (int k = 0; k < m - r.rank; ++k) expect *= p;
        assert(cnt == expect);  // p^(m - rank) solutions
        assert((r.status == 1) == (cnt == 1));
        int free_cols = 0;
        for (int c = 0; c < m; ++c) free_cols += r.where[c] == -1;
        assert(free_cols == m - r.rank);
    }
    // Large prime: planted solutions and contradictions.
    const long long P = 1000000007;
    for (int it = 0; it < 200; ++it) {
        int n = 1 + rng() % 40, m = 1 + rng() % 40;
        vector<vector<long long>> a(n, vector<long long>(m + 1));
        vector<long long> x0(m);
        for (auto& v : x0) v = rng() % P;
        int zero_col = (it % 4 == 0) ? (int)(rng() % m) : -1;
        for (auto& r : a) {
            long long s = 0;
            for (int j = 0; j < m; ++j) {
                r[j] = (j == zero_col) ? 0 : (it % 7 == 0 ? P - 1 : rng() % P);
                s = (s + r[j] * x0[j]) % P;
            }
            r[m] = s;
        }
        GaussResult r = gauss_mod_prime(a, P);
        assert(r.status != 0 && satisfies(a, r.x, P));
        if (zero_col >= 0) assert(r.where[zero_col] == -1);
        if (n >= 2) {  // row 0 copied with another right side: impossible
            a[n - 1] = a[0];
            a[n - 1][m] = (a[0][m] + 1 + rng() % (P - 1)) % P;
            assert(gauss_mod_prime(a, P).status == 0);
        }
    }
    return 0;
}
