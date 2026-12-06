// Template: Stoer-Wagner global minimum cut
// Signal: one undirected graph with non-negative edge weights; "remove edges of least total weight so that the graph
//   falls apart", "the weakest place of a network", with no source and no sink given.
// Assumes: vertices 1..n as read from the input (StoerWagner sw(n)); undirected edges, weights >= 0 (long long);
//   parallel edges add up, self-loops are ignored; n >= 2 for a cut to exist (n < 2 returns {0, {}}).
// Exposes: StoerWagner with add_edge(u, v, w); min_cut() -> {value, side}: side lists the vertices of one side of a
//   minimum cut (sorted). A disconnected graph gives value 0. min_cut() may be called again (it works on a copy).
// Complexity: O(n^3) time (n - 1 phases, each O(n^2) with the adjacency matrix), O(n^2) memory: w + copy, 4 MB at n = 500.
// Main trap: growing the phase in any order other than "most tightly connected first"; reading the cut of the phase
//   before the last vertex is added; forgetting to sum parallel edges; int overflow of the key sums.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/global-min-cut/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/global-min-cut/globalmincut/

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
    // The worked example of the topic page: global minimum cut 4, side {3, 4, 7, 8}.
    StoerWagner sw(8);
    int es[12][3] = {{1, 2, 2}, {1, 5, 3}, {2, 3, 3}, {2, 5, 2}, {2, 6, 2}, {3, 4, 4},
                     {3, 7, 2}, {4, 7, 2}, {4, 8, 2}, {5, 6, 3}, {6, 7, 1}, {7, 8, 3}};
    for (auto &e : es) sw.add_edge(e[0], e[1], e[2]);
    auto [value, side] = sw.min_cut();
    printf("%lld\n", value);
    for (int v : side) printf("%d ", v);
    printf("\n");
    return 0;
}
