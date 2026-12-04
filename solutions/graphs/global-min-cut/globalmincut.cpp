// Problem: Minimum Cut
// Judge: POJ 2914
// Source URL: http://poj.org/problem?id=2914
// Topic: global minimum cut (Stoer-Wagner)
// Idea: one undirected multigraph per test case, no source and no sink: the answer is the global minimum cut.
//   "C edges between A and B" is one edge of weight C (parallel lines add up). Vertices are 0-based in the input and
//   shifted to 1..N once while reading. A disconnected graph prints 0, which the algorithm gives by itself.
// Complexity: O(N^3) per test case, N <= 500.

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
    int n, m;
    while (scanf("%d %d", &n, &m) == 2) {
        StoerWagner sw(n);
        for (int i = 0; i < m; ++i) {
            int a, b;
            long long c;
            scanf("%d %d %lld", &a, &b, &c);
            sw.add_edge(a + 1, b + 1, c);
        }
        printf("%lld\n", sw.min_cut().first);
    }
    return 0;
}
