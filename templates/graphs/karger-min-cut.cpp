// Template: Karger's randomized global minimum cut (repeated random contraction)
// Signal: a global minimum cut where a simple randomized method is enough (small n, many cheap trials), or a
//   problem that needs to sample / count near-minimum cuts; otherwise prefer the deterministic Stoer-Wagner.
// Assumes: vertices 1..n as read from the input (KargerMinCut km(n)); undirected edges with weights >= 0;
//   parallel edges and self-loops allowed; n >= 2.
// Exposes: KargerMinCut with add_edge(u, v, w); min_cut(trials) -> {value, side}: the best cut over `trials`
//   independent contractions (side = vertices on the side of vertex 1, sorted). One trial finds a fixed minimum cut
//   with probability at least 2 / (n (n - 1)); with T trials the failure probability is at most exp(-2T / (n (n - 1))).
// Complexity: O(m log m) per trial (sort by random clocks, then Kruskal with a DSU); memory O(n + m).
// Main trap: too few trials (about n^2 / 2 * ln(1 / failure) are needed); choosing the edge uniformly when the edges
//   have weights (an edge must be contracted with probability proportional to its weight).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/global-min-cut/

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <random>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

struct KargerMinCut {
    int n;
    vector<tuple<int, int, long long>> edges;
    mt19937_64 rng{20261203};

    explicit KargerMinCut(int n) : n(n) {}

    void add_edge(int u, int v, long long w) {
        if (u != v && w > 0) edges.emplace_back(u, v, w);
    }

    // One random contraction. Each edge rings at an exponential time with rate w; contracting in ring order picks
    // the next edge with probability proportional to its weight, as in Karger's algorithm.
    pair<long long, vector<int>> trial() {
        int m = static_cast<int>(edges.size());
        vector<pair<double, int>> order(m);
        uniform_real_distribution<double> unif(0.0, 1.0);
        for (int i = 0; i < m; ++i) {
            double u = 1.0 - unif(rng);  // in (0, 1]
            order[i] = {-log(u) / static_cast<double>(get<2>(edges[i])), i};
        }
        sort(order.begin(), order.end());
        vector<int> parent(n + 1);
        iota(parent.begin(), parent.end(), 0);
        auto find = [&](int v) {
            while (parent[v] != v) v = parent[v] = parent[parent[v]];
            return v;
        };
        int parts = n;
        for (int k = 0; k < m && parts > 2; ++k) {
            auto [u, v, w] = edges[order[k].second];
            int a = find(u), b = find(v);
            if (a != b) parent[a] = b, --parts;
        }
        long long cut = 0;
        for (auto [u, v, w] : edges)
            if (find(u) != find(v)) cut += w;
        vector<int> side;  // with more than 2 parts left the graph is disconnected and the cut is 0
        for (int v = 1; v <= n; ++v)
            if (find(v) == find(1)) side.push_back(v);
        return {cut, side};
    }

    pair<long long, vector<int>> min_cut(int trials) {
        pair<long long, vector<int>> best{-1, {}};
        for (int t = 0; t < trials; ++t) {
            auto cur = trial();
            if (best.first < 0 || cur.first < best.first) best = cur;
        }
        return best;
    }
};

int main() {
    // The worked example of the topic page: minimum cut 4 ({1, 2, 5, 6} against {3, 4, 7, 8}).
    KargerMinCut km(8);
    int es[12][3] = {{1, 2, 2}, {1, 5, 3}, {2, 3, 3}, {2, 5, 2}, {2, 6, 2}, {3, 4, 4},
                     {3, 7, 2}, {4, 7, 2}, {4, 8, 2}, {5, 6, 3}, {6, 7, 1}, {7, 8, 3}};
    for (auto &e : es) km.add_edge(e[0], e[1], e[2]);
    auto [value, side] = km.min_cut(200);
    printf("%lld\n", value);
    for (int v : side) printf("%d ", v);
    printf("\n");
    return 0;
}
