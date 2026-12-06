// Problem: Going in Cycle!! (UVa 11090)
// Judge: UVa Online Judge
// Source URL: https://onlinejudge.org/external/110/11090.pdf
// Topic: minimum mean cycle (Karp's theorem), https://mtuann.github.io/competitive-programming-cpp/topics/graphs/minimum-mean-cycle/
// Idea: d[k][v] = minimum weight of a walk with exactly k edges ending at v, starting anywhere (d[0][v] = 0 for
// every v). The minimum cycle mean is min over v of max over k < n of (d[n][v] - d[k][v]) / (n - k), compared as
// exact fractions; no finite d[n][v] means no cycle. O(n * m) per case, n <= 50.
// Output: "Case #x: " and the mean with two decimals, or "No cycle found.".

#include <cstdio>
#include <vector>

using namespace std;

const long long INF = (long long)4e18;

struct Edge {
    int from, to;
    long long weight;
};

int main() {
    int cases;
    if (scanf("%d", &cases) != 1) return 0;
    for (int tc = 1; tc <= cases; ++tc) {
        int n, m;
        scanf("%d %d", &n, &m);
        vector<Edge> edges(m);
        for (Edge &e : edges) scanf("%d %d %lld", &e.from, &e.to, &e.weight);

        vector<vector<long long>> d(n + 1, vector<long long>(n + 1, INF));
        for (int v = 1; v <= n; ++v) d[0][v] = 0;  // a walk may start anywhere
        for (int k = 1; k <= n; ++k)
            for (const Edge &e : edges)
                if (d[k - 1][e.from] != INF && d[k - 1][e.from] + e.weight < d[k][e.to])
                    d[k][e.to] = d[k - 1][e.from] + e.weight;

        bool found = false;
        long long best_num = 0, best_den = 1;
        for (int v = 1; v <= n; ++v) {
            if (d[n][v] == INF) continue;
            long long hi_num = 0, hi_den = 0;  // max over k of (d[n][v] - d[k][v]) / (n - k)
            for (int k = 0; k < n; ++k) {
                if (d[k][v] == INF) continue;
                long long a = d[n][v] - d[k][v], b = n - k;
                if (hi_den == 0 || a * hi_den > hi_num * b) hi_num = a, hi_den = b;  // |a| <= 5e8, b <= 50: no overflow
            }
            if (!found || hi_num * best_den < best_num * hi_den) found = true, best_num = hi_num, best_den = hi_den;
        }
        if (!found) printf("Case #%d: No cycle found.\n", tc);
        else printf("Case #%d: %.2f\n", tc, (double)best_num / best_den);
    }
    return 0;
}
