// Template: size of a maximum matching in a general graph by the rank of a random Tutte matrix (Lovász 1979)
// Signal: only the SIZE of a maximum matching (or "is there a perfect matching?") is needed, n up to a few hundred,
//         and a tiny one-sided error is acceptable; also a cross-check for a blossom implementation.
// Assumes: vertices 1..n, undirected edges (u, v) with u != v (self-loops are skipped); prime P = 998244353.
// Exposes: tutte_matching_size(n, edges, seed) -> size. Never too large; too small with probability <= n / (P - 1) per call.
// Complexity: O(n^3) time (one Gaussian elimination mod P), O(n^2) memory.
// Main trap: putting the same random value at (u, v) and (v, u): the matrix must be skew-symmetric (T[v][u] = -T[u][v]),
//            otherwise the rank no longer measures matchings.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/general-matching/#randomized-the-tutte-matrix

#include <cstdint>
#include <iostream>
#include <random>
#include <utility>
#include <vector>

using namespace std;

const long long TUTTE_P = 998244353;

long long tutte_pow(long long a, long long e) {
    long long r = 1;
    for (a %= TUTTE_P; e > 0; e >>= 1, a = a * a % TUTTE_P)
        if (e & 1) r = r * a % TUTTE_P;
    return r;
}

// rank(T) = 2 * (maximum matching size) when the x_uv are independent indeterminates; random nonzero values keep the
// rank with probability >= 1 - n / (P - 1) (Schwartz-Zippel on one nonzero minor of degree <= n).
int tutte_matching_size(int n, const vector<pair<int, int>>& edges, uint64_t seed) {
    mt19937_64 rng(seed);
    vector<vector<long long>> t(n, vector<long long>(n, 0));
    for (auto [u, v] : edges) {
        if (u == v) continue;
        long long x = (long long)(rng() % (TUTTE_P - 1)) + 1;  // a random nonzero value
        t[u - 1][v - 1] = x;
        t[v - 1][u - 1] = TUTTE_P - x;  // skew-symmetric
    }
    int rank = 0;
    for (int col = 0; col < n && rank < n; ++col) {
        int sel = rank;
        while (sel < n && t[sel][col] == 0) ++sel;
        if (sel == n) continue;
        swap(t[sel], t[rank]);
        long long inv = tutte_pow(t[rank][col], TUTTE_P - 2);
        for (int i = rank + 1; i < n; ++i) {
            if (t[i][col] == 0) continue;
            long long f = t[i][col] * inv % TUTTE_P;
            for (int j = col; j < n; ++j) t[i][j] = (t[i][j] - f * t[rank][j] % TUTTE_P + TUTTE_P) % TUTTE_P;
        }
        ++rank;
    }
    return rank / 2;
}

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<pair<int, int>> edges(m);
    for (auto& [u, v] : edges) cin >> u >> v;
    cout << tutte_matching_size(n, edges, 20261203) << '\n';
    return 0;
}
