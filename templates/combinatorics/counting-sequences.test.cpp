// Stress test: the sequence tables against brute-force enumeration of set partitions, permutations and
// integer partitions, several moduli, plus the exact long long boundaries printed on the page.
#define main template_demo_main
#include "counting-sequences.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <climits>
#include <numeric>

// Set partitions of {0..n-1} as restricted growth strings: cnt[k] = partitions with k blocks.
void rgs(int i, int n, int blocks, vector<long long>& cnt, vector<int>& a) {
    if (i == n) { ++cnt[blocks]; return; }
    for (int b = 0; b <= blocks; ++b) {
        a[i] = b;
        rgs(i + 1, n, max(blocks, b + 1), cnt, a);
    }
}

// Partitions of n into parts <= k, plain recursion.
long long parts(int n, int k) {
    if (n == 0) return 1;
    if (k == 0) return 0;
    return parts(n, k - 1) + (n >= k ? parts(n - k, k) : 0);
}

int main() {
    // The page's numbers.
    {
        const int MOD = 1000000007;
        auto S2 = stirling2_table(5, MOD);
        auto c1 = stirling1_table(5, MOD);
        assert(S2[5][2] == 15 && S2[4][2] == 7 && S2[3][2] == 3 && S2[5][3] == 25 && S2[0][0] == 1 && S2[3][0] == 0);
        assert(c1[5][2] == 50 && c1[4][2] == 11 && c1[3][1] == 2);
        auto B = bell_numbers(10, MOD);
        long long bw[] = {1, 1, 2, 5, 15, 52, 203, 877, 4140, 21147, 115975};
        for (int n = 0; n <= 10; ++n) assert(B[n] == bw[n]);
        auto p = partitions_pentagonal(100, MOD);
        assert(p[5] == 7 && p[10] == 42 && p[100] == 190569292);
        auto D = derangements(10, MOD);
        assert(D[0] == 1 && D[1] == 0 && D[4] == 9 && D[10] == 1334961);
        auto A = eulerian_table(4, MOD);
        assert(A[4][0] == 1 && A[4][1] == 11 && A[4][2] == 11 && A[4][3] == 1);
        assert(stirling2_row(5, MOD) == vector<long long>({0, 1, 15, 25, 10, 1}));
    }
    // Brute force against every table for small n, several moduli (also composite and tiny ones).
    for (int mod : {1000000007, 998244353, 1000000000, 7, 2}) {
        const int N = 8;
        auto S2 = stirling2_table(N, mod);
        auto c1 = stirling1_table(N, mod);
        auto B = bell_numbers(N, mod);
        auto D = derangements(N, mod);
        auto A = eulerian_table(N, mod);
        auto P = partitions_pentagonal(60, mod);
        for (int n = 0; n <= N; ++n) {
            vector<long long> cnt(n + 1, 0);
            vector<int> a(n);
            rgs(0, n, 0, cnt, a);
            long long total = 0;
            for (int k = 0; k <= n; ++k) {
                assert(S2[n][k] == cnt[k] % mod);
                total += cnt[k];
            }
            assert(B[n] == total % mod);
            auto row = stirling2_row(n, mod);
            for (int k = 0; k <= n; ++k) assert(row[k] == S2[n][k]);
            // Permutations: cycles, fixed points, ascents.
            vector<int> perm(n);
            iota(perm.begin(), perm.end(), 0);
            vector<long long> cyc(n + 1, 0), asc(n + 1, 0);
            long long der = 0;
            do {
                vector<bool> seen(n, false);
                int cycles = 0, fixed = 0, ascents = 0;
                for (int i = 0; i < n; ++i) {
                    if (perm[i] == i) ++fixed;
                    if (i + 1 < n && perm[i] < perm[i + 1]) ++ascents;
                    if (!seen[i]) {
                        ++cycles;
                        for (int j = i; !seen[j]; j = perm[j]) seen[j] = true;
                    }
                }
                ++cyc[cycles];
                ++asc[ascents];
                if (fixed == 0) ++der;
            } while (next_permutation(perm.begin(), perm.end()));
            for (int k = 0; k <= n; ++k) assert(c1[n][k] == cyc[k] % mod);
            for (int k = 0; k <= n; ++k) assert(A[n][k] == asc[k] % mod);
            assert(D[n] == der % mod);
        }
        for (int n = 0; n <= 60; ++n) assert(P[n] == parts(n, n) % mod);
    }
    // Exact long long boundaries (the page's table): last n whose value (or whole row) fits in long long.
    {
        const int N = 30;
        vector<vector<__int128>> S2(N + 1, vector<__int128>(N + 2, 0)), c1 = S2;
        S2[0][0] = c1[0][0] = 1;
        for (int n = 1; n <= N; ++n)
            for (int k = 1; k <= n; ++k) {
                S2[n][k] = k * S2[n - 1][k] + S2[n - 1][k - 1];
                c1[n][k] = (n - 1) * c1[n - 1][k] + c1[n - 1][k - 1];
            }
        auto rowfits = [&](vector<__int128>& r) { return *max_element(r.begin(), r.end()) <= (__int128)LLONG_MAX; };
        assert(rowfits(S2[25]) && !rowfits(S2[26]));
        assert(rowfits(c1[20]) && !rowfits(c1[21]));
        __int128 b25 = 0, b26 = 0;
        for (int k = 0; k <= 26; ++k) b25 += S2[25][k], b26 += S2[26][k];
        assert(b25 <= (__int128)LLONG_MAX && b26 > (__int128)LLONG_MAX && (long long)b25 == 4638590332229999353LL);
        vector<__int128> D(N + 1);
        D[0] = 1, D[1] = 0;
        for (int n = 2; n <= N; ++n) D[n] = (n - 1) * (D[n - 1] + D[n - 2]);
        assert(D[20] <= (__int128)LLONG_MAX && D[21] > (__int128)LLONG_MAX);
        vector<__int128> p(420, 0);
        p[0] = 1;
        for (int part = 1; part < 420; ++part)
            for (int n = part; n < 420; ++n) p[n] += p[n - part];
        assert(p[405] <= (__int128)LLONG_MAX && p[406] > (__int128)LLONG_MAX);
    }
    // Pentagonal theorem at a larger size against the O(N^2) partition DP.
    {
        const int N = 3000, MOD = 1000000007;
        auto P = partitions_pentagonal(N, MOD);
        vector<long long> q(N + 1, 0);
        q[0] = 1;
        for (int part = 1; part <= N; ++part)
            for (int n = part; n <= N; ++n) q[n] = (q[n] + q[n - part]) % MOD;
        for (int n = 0; n <= N; ++n) assert(P[n] == q[n]);
    }
    cout << "counting-sequences: OK\n";
    return 0;
}
