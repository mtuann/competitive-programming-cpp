// Stress test: catalan, paths_nonneg and ballot_table against enumeration of all +1 / -1 words.
#define main template_demo_main
#include "catalan-ballot.cpp"
#undef main

#include <cassert>
#include <climits>

// Brute force: all 2^len words from height a; count those ending at b, never below 0, never above cap.
long long brute_paths(int len, int a, int b, int cap) {
    long long cnt = 0;
    for (int mask = 0; mask < (1 << len); ++mask) {
        int h = a;
        bool ok = true;
        for (int i = 0; i < len && ok; ++i) {
            h += (mask >> i & 1) ? 1 : -1;
            if (h < 0 || h > cap) ok = false;
        }
        if (ok && h == b) ++cnt;
    }
    return cnt;
}

int main() {
    const long long P = 1000000007LL;
    // The page's numbers: C_3 = 5 (sample n = 6), 20 - 15 = 5, prefix "(()" of n = 6 -> 2, depth <= 2 -> 4.
    {
        Comb c(40, P);
        assert(catalan(c, 3) == 5 && c.binom(6, 3) == 20 && c.binom(6, 4) == 15);
        assert(paths_nonneg(c, 3, 1, 0) == 2);
        assert(ballot_table(6, 3, P)[6][0] == 5 && ballot_table(6, 2, P)[6][0] == 4 && ballot_table(6, 1, P)[6][0] == 1);
        long long want[] = {1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862, 16796};
        for (int m = 0; m <= 10; ++m) assert(catalan(c, m) == want[m]);
        assert(paths_nonneg(c, 5, 0, 0) == 0 && paths_nonneg(c, 4, 0, 6) == 0 && paths_nonneg(c, 0, 2, 2) == 1);
    }
    // Every len <= 14, every start / end height, against enumeration (several primes, also tiny ones).
    for (long long p : {1000000007LL, 998244353LL, 10007LL}) {
        Comb c(40, p);
        for (int len = 0; len <= 14; ++len)
            for (int a = 0; a <= 8; ++a)
                for (int b = 0; b <= 8; ++b) assert(paths_nonneg(c, len, a, b) == brute_paths(len, a, b, 100) % p);
        for (int n = 0; n <= 14; ++n)
            for (int cap = 0; cap <= 8; ++cap) {
                auto dp = ballot_table(n, cap, p);
                for (int h = 0; h <= cap; ++h) assert(dp[n][h] == brute_paths(n, 0, h, cap) % p);
            }
    }
    // Catalan modulo P against the exact recurrence C_{m+1} = sum C_i C_{m-i} in __int128 (m <= 35),
    // and the long long boundary: C_35 fits, C_36 does not.
    {
        Comb c(100, P);
        vector<__int128> C(40, 0);
        C[0] = 1;
        for (int m = 0; m + 1 < 40; ++m)
            for (int i = 0; i <= m; ++i) C[m + 1] += C[i] * C[m - i];
        for (int m = 0; m < 40; ++m) assert(catalan(c, m) == (long long)(C[m] % P));
        assert(C[35] <= (__int128)LLONG_MAX && C[36] > (__int128)LLONG_MAX);
        assert((long long)C[35] == 3116285494907301262LL);
    }
    // Large table: C_{500000} against the O(m) product C_{m+1} = C_m * 2(2m+1) / (m+2).
    {
        const int M = 500000;
        Comb c(2 * M + 2, P);
        long long cur = 1;
        for (int m = 0; m < M; ++m) cur = cur * (2 * (2LL * m + 1) % P) % P * mod_pow(m + 2, P - 2, P) % P;
        assert(catalan(c, M) == cur);
    }
    cout << "catalan-ballot: OK\n";
    return 0;
}
