// Template: tables of the classical counting sequences modulo any m (no division anywhere)
// Signal: set partitions into k blocks, permutations with k cycles, all set partitions, partitions of an
//         integer, permutations without fixed points, permutations with k ascents.
// Assumes: 1 <= mod <= 2^31 - 1 (products of two residues fit in long long); every table is indexed by
//          the value itself: S[n][k] for 0 <= k <= n <= N (jagged: row n has n + 1 entries),
//          bell[0..N], part[0..N], der[0..N], E[n][k] for 0 <= k <= n (E[n][n] = 0 for n >= 1).
// Exposes: stirling2_table, stirling1_table (unsigned, cycles), stirling2_row (one row, rolling),
//          bell_numbers (Bell triangle), partitions_pentagonal, derangements, eulerian_table.
// Complexity: the three n x k tables O(N^2) time and 4 (N + 1)(N + 2) / 2 bytes (50 MB at N = 5000);
//             stirling2_row O(n^2) time, 8 (n + 1) bytes; bell_numbers O(N^2) time, O(N) memory;
//             partitions_pentagonal O(N sqrt N); derangements O(N).
// Main trap: S(0, 0) = 1 but S(n, 0) = 0 for n >= 1; the pentagonal signs go + + - - + + ...
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/special-counting-sequences/

#include <iostream>
#include <vector>

using namespace std;

// S2(n, k): ways to split {1..n} into k non-empty unlabeled blocks.
// Element n is alone (S2(n-1, k-1)) or joins one of the k blocks of a partition of {1..n-1}.
vector<vector<int>> stirling2_table(int N, int mod) {
    vector<vector<int>> S(N + 1);
    for (int n = 0; n <= N; ++n) {
        S[n].assign(n + 1, 0);
        if (n == 0) { S[0][0] = 1 % mod; continue; }
        for (int k = 1; k <= n; ++k) {
            long long joins = k < n ? (long long)k * S[n - 1][k] : 0;   // S2(n-1, n) = 0
            S[n][k] = (int)((joins + S[n - 1][k - 1]) % mod);
        }
    }
    return S;
}

// c(n, k): permutations of n elements with exactly k cycles (unsigned Stirling numbers of the first kind).
// Element n is a fixed point (c(n-1, k-1)) or is inserted after one of the n - 1 elements of a cycle.
vector<vector<int>> stirling1_table(int N, int mod) {
    vector<vector<int>> c(N + 1);
    for (int n = 0; n <= N; ++n) {
        c[n].assign(n + 1, 0);
        if (n == 0) { c[0][0] = 1 % mod; continue; }
        for (int k = 1; k <= n; ++k) {
            long long inserted = k < n ? (long long)(n - 1) * c[n - 1][k] : 0;
            c[n][k] = (int)((inserted + c[n - 1][k - 1]) % mod);
        }
    }
    return c;
}

// Row n of S2 only, keeping one row: O(n) memory. Inner loop runs k downwards so row[k - 1] is still old.
vector<long long> stirling2_row(int n, long long mod) {
    vector<long long> row(n + 1, 0);
    row[0] = 1 % mod;
    for (int m = 1; m <= n; ++m) {
        for (int k = m; k >= 1; --k) row[k] = (k * row[k] + row[k - 1]) % mod;
        row[0] = 0;
    }
    return row;
}

// Bell numbers B(0..N) by the Bell triangle: each row starts with the last entry of the row above,
// and each next entry is left neighbour + the entry above that neighbour. B(n) = first entry of row n.
vector<long long> bell_numbers(int N, long long mod) {
    vector<long long> bell(N + 1), row{1 % mod};
    bell[0] = 1 % mod;
    for (int n = 1; n <= N; ++n) {
        vector<long long> next{row.back()};
        for (long long x : row) next.push_back((next.back() + x) % mod);
        bell[n] = next[0];
        row = next;
    }
    return bell;
}

// p(0..N), the number of partitions of n, by Euler's pentagonal number theorem:
// p(n) = sum over k >= 1 of (-1)^(k+1) [ p(n - k(3k-1)/2) + p(n - k(3k+1)/2) ].
vector<long long> partitions_pentagonal(int N, long long mod) {
    vector<long long> p(N + 1, 0);
    p[0] = 1 % mod;
    for (int n = 1; n <= N; ++n) {
        long long s = 0;
        for (int k = 1;; ++k) {
            int g1 = k * (3 * k - 1) / 2, g2 = k * (3 * k + 1) / 2;
            if (g1 > n) break;
            long long term = p[n - g1] + (g2 <= n ? p[n - g2] : 0);
            s += (k % 2 == 1) ? term : mod - term % mod;   // signs + + - - + + ... in pairs
        }
        p[n] = s % mod;
    }
    return p;
}

// D(0..N), permutations without fixed points: D(n) = (n - 1)(D(n - 1) + D(n - 2)), D(0) = 1, D(1) = 0.
vector<long long> derangements(int N, long long mod) {
    vector<long long> D(N + 1, 0);
    D[0] = 1 % mod;
    for (int n = 2; n <= N; ++n) D[n] = (long long)(n - 1) % mod * ((D[n - 1] + D[n - 2]) % mod) % mod;
    return D;
}

// A(n, k): permutations of n elements with exactly k ascents (Eulerian numbers), A(0, 0) = 1.
// Inserting n into a permutation of n - 1 keeps the ascent count in k + 1 gaps and adds one in n - k gaps.
vector<vector<int>> eulerian_table(int N, int mod) {
    vector<vector<int>> A(N + 1);
    for (int n = 0; n <= N; ++n) {
        A[n].assign(n + 1, 0);
        if (n == 0) { A[0][0] = 1 % mod; continue; }
        for (int k = 0; k < n; ++k) {
            long long keep = (long long)(k + 1) * A[n - 1][k] % mod;   // row n - 1 has n entries
            long long add = k > 0 ? (long long)(n - k) * A[n - 1][k - 1] % mod : 0;
            A[n][k] = (int)((keep + add) % mod);
        }
    }
    return A;
}

int main() {
    const int MOD = 1000000007;
    auto S2 = stirling2_table(5, MOD);
    auto c = stirling1_table(5, MOD);
    cout << S2[5][2] << ' ' << c[5][2] << ' ' << bell_numbers(5, MOD)[5] << ' ' << partitions_pentagonal(5, MOD)[5]
         << ' ' << derangements(4, MOD)[4] << ' ' << eulerian_table(4, MOD)[4][1] << '\n';   // 15 50 52 7 9 11
    return 0;
}
