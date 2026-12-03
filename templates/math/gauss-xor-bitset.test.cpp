// Stress test: gauss_xor against enumeration of all 2^m assignments (solvable or not, number of
// solutions = 2^(m - rank)), rank_xor against the same rank, and big random systems with a planted
// solution checked by substitution (m up to 600, W = 1024).
#define main template_demo_main
#include "gauss-xor-bitset.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(777);

int main() {
    for (int it = 0; it < 5000; ++it) {
        int n = 1 + rng() % 8, m = 1 + rng() % 10;
        vector<bitset<64>> a(n);
        for (auto& r : a)
            for (int j = 0; j <= m; ++j) r[j] = rng() % 3 == 0;
        if (n >= 2 && rng() % 3 == 0) a[n - 1] = a[0] ^ a[1];  // dependent row
        if (n >= 2 && rng() % 4 == 0) a[n - 1].flip(m);          // maybe a contradiction
        long long cnt = 0;
        for (int mask = 0; mask < (1 << m); ++mask) {
            bool ok = true;
            for (int i = 0; i < n && ok; ++i) {
                int s = 0;
                for (int j = 0; j < m; ++j) s ^= a[i][j] & ((mask >> j) & 1);
                ok = s == a[i][m];
            }
            cnt += ok;
        }
        bitset<64> x;
        int r = gauss_xor(a, m, x);
        vector<bitset<64>> left = a;
        for (auto& row : left) row[m] = 0;
        int rk = rank_xor(left, m);
        if (cnt == 0) {
            assert(r == -1);
            continue;
        }
        assert(r == rk && cnt == (1LL << (m - r)));
        for (int i = 0; i < n; ++i) {
            bitset<64> lhs = a[i];
            lhs[m] = 0;
            assert((int)((lhs & x).count() % 2) == (int)a[i][m]);
        }
    }
    for (int it = 0; it < 20; ++it) {
        int n = 1 + rng() % 600, m = 1 + rng() % 600;
        bitset<1024> x0;
        for (int j = 0; j < m; ++j) x0[j] = rng() & 1;
        vector<bitset<1024>> a(n);
        for (auto& r : a) {
            for (int j = 0; j < m; ++j) r[j] = rng() & 1;
            r[m] = (r & x0).count() % 2;  // bit m of x0 is 0, so it does not count itself
        }
        bitset<1024> x;
        int r = gauss_xor(a, m, x);
        assert(r >= 0);
        for (int i = 0; i < n; ++i) {
            bitset<1024> lhs = a[i];
            lhs[m] = 0;
            assert((int)((lhs & x).count() % 2) == (int)a[i][m]);
        }
    }
    return 0;
}
