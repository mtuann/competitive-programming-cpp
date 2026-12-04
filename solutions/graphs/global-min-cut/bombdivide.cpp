// Problem: 10989 - Bomb, Divide and Conquer
// Judge: UVa
// Source URL: https://onlinejudge.org/external/109/10989.pdf
// Topic: global minimum cut (Stoer-Wagner)
// Idea: "the cheapest set of roads whose removal leaves some pair of cities disconnected" is the global minimum cut
//   of the road graph (0 if it is already disconnected). Cities are 1..n as in the template.
// Complexity: O(n^3) per test case, n <= 150.

#include <algorithm>
#include <climits>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct StoerWagner {
    int n;
    vector<vector<long long>> w;  // w[u][v]: total weight between u and v, 1-based

    explicit StoerWagner(int n) : n(n), w(n + 1, vector<long long>(n + 1, 0)) {}

    void add_edge(int u, int v, long long c) {
        if (u == v) return;
        w[u][v] += c;
        w[v][u] += c;
    }

    pair<long long, vector<int>> min_cut() const {
        if (n < 2) return {0, {}};
        vector<vector<long long>> g = w;
        vector<vector<int>> group(n + 1);  // original vertices inside each super-vertex
        for (int v = 1; v <= n; ++v) group[v] = {v};
        vector<char> merged(n + 1, 0);
        long long best = LLONG_MAX;
        vector<int> side;
        for (int alive = n; alive > 1; --alive) {  // one phase per contraction
            vector<long long> key(n + 1, 0);       // key[v] = weight from v to the set A grown so far
            vector<char> in_a(n + 1, 0);
            int s = 0, t = 0;
            for (int k = 0; k < alive; ++k) {
                int sel = 0;
                for (int v = 1; v <= n; ++v)
                    if (!merged[v] && !in_a[v] && (sel == 0 || key[v] > key[sel])) sel = v;
                in_a[sel] = 1;
                s = t, t = sel;
                for (int v = 1; v <= n; ++v)
                    if (!merged[v] && !in_a[v]) key[v] += g[sel][v];
            }
            if (key[t] < best) best = key[t], side = group[t];  // cut of the phase: t against the rest
            group[s].insert(group[s].end(), group[t].begin(), group[t].end());
            for (int v = 1; v <= n; ++v) g[s][v] += g[t][v], g[v][s] = g[s][v];  // contract t into s
            g[s][s] = 0;
            merged[t] = 1;
        }
        sort(side.begin(), side.end());
        return {best, side};
    }
};

int main() {
    int cases;
    if (scanf("%d", &cases) != 1) return 0;
    for (int tc = 1; tc <= cases; ++tc) {
        int n, m;
        scanf("%d %d", &n, &m);
        StoerWagner sw(n);
        for (int i = 0; i < m; ++i) {
            int a, b;
            long long c;
            scanf("%d %d %lld", &a, &b, &c);
            sw.add_edge(a, b, c);
        }
        printf("Case #%d: %lld\n", tc, sw.min_cut().first);
    }
    return 0;
}
