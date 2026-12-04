// Checker for Library Checker Matching on General Graph (any maximum matching is accepted):
// ./check <in> <sol-out> <brute-out>. The answer is X, then X pairs "a b" (0-based): every pair must be an edge of the
// input and no vertex may appear twice. Its size must equal the first number of <brute-out>;
// when <brute-out> is empty (max tests) the checker computes the maximum itself as rank(random Tutte matrix) / 2,
// an independent algebraic method (wrong with probability at most n / 10^9).
#include <cstdio>
#include <random>
#include <set>
#include <utility>
#include <vector>
using namespace std;

static long long pw(long long a, long long e, long long p) {
    long long r = 1;
    for (a %= p; e; e >>= 1, a = a * a % p)
        if (e & 1) r = r * a % p;
    return r;
}

int main(int argc, char **argv) {
    if (argc < 4) return 2;
    FILE *in = fopen(argv[1], "r"), *so = fopen(argv[2], "r"), *bo = fopen(argv[3], "r");
    if (!in || !so) return 2;
    int n, m;
    if (fscanf(in, "%d %d", &n, &m) != 2) return 2;
    vector<pair<int, int>> e(m);
    set<pair<int, int>> es;
    for (auto &[u, v] : e) fscanf(in, "%d %d", &u, &v), ++u, ++v, es.insert({u, v}), es.insert({v, u});
    long long size;
    if (fscanf(so, "%lld", &size) != 1) return 1;
    if (size < 0 || 2 * size > n) return 1;
    vector<char> used(n + 1, 0);
    for (long long i = 0; i < size; ++i) {
        int a, b;
        if (fscanf(so, "%d %d", &a, &b) != 2 || a < 0 || a >= n || b < 0 || b >= n) return 1;
        ++a, ++b;
        if (a == b || used[a] || used[b] || !es.count({a, b})) return 1;
        used[a] = used[b] = 1;
    }
    int extra;
    if (fscanf(so, "%d", &extra) == 1) return 1;
    long long best;
    if (bo && fscanf(bo, "%lld", &best) == 1) return size == best ? 0 : 1;
    const long long P = 1000000007;
    mt19937_64 rng(12345);
    vector<vector<long long>> t(n, vector<long long>(n, 0));
    for (auto [u, v] : e) {
        long long x = (long long)(rng() % (P - 1)) + 1;
        t[u - 1][v - 1] = x, t[v - 1][u - 1] = P - x;
    }
    int r = 0;
    for (int c = 0; c < n && r < n; ++c) {
        int s = r;
        while (s < n && !t[s][c]) ++s;
        if (s == n) continue;
        swap(t[s], t[r]);
        long long inv = pw(t[r][c], P - 2, P);
        for (int i = r + 1; i < n; ++i)
            if (t[i][c]) {
                long long f = t[i][c] * inv % P;
                for (int j = c; j < n; ++j) t[i][j] = (t[i][j] - f * t[r][j] % P + P) % P;
            }
        ++r;
    }
    return size == r / 2 ? 0 : 1;
}
