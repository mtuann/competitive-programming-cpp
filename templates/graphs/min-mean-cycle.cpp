// Template: Minimum Mean Cycle (Karp)
// Signal: "the cycle with the smallest average edge weight" in a directed graph; n * m and an (n + 1) x n table fit.
// Assumes: vertices 1..n, an edge list {from, to, weight} read directly (1-based), integer weights (any sign);
//          self-loops and parallel edges are allowed; the graph need not be strongly connected.
// Exposes: min_mean_cycle(n, edges) -> {has_cycle, num, den, cycle_edges}; the minimum mean is exactly num / den
//          (den > 0, reduced), cycle_edges lists edge indices of one optimal simple cycle in walking order.
// Complexity: O(n * m) time, O(n^2) memory for the table d[k][v] (k = 0..n), O(n * m) more to recover the cycle.
// Main trap: d[0][v] = 0 for EVERY v (walks may start anywhere), and the max over k is taken before the min over v;
//            compare the fractions exactly (cross-multiplication), never with doubles.
// Demo input: n m, then m directed edges "a b w" (1 <= a, b <= n).
// Demo output: "num/den", then k and the k vertices of an optimal cycle; or "NO CYCLE".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/minimum-mean-cycle/

#include <algorithm>
#include <iostream>
#include <limits>
#include <numeric>
#include <vector>

using namespace std;

const long long INF = numeric_limits<long long>::max() / 4;

struct Edge {
    int from;
    int to;
    long long weight;
};

struct MeanCycleResult {
    bool has_cycle;
    long long num, den;       // minimum mean = num / den
    vector<int> cycle_edges;  // indices into edges; edge i ends where edge i + 1 starts, the last closes the cycle
};

MeanCycleResult min_mean_cycle(int n, const vector<Edge> &edges) {
    // d[k][v] = minimum weight of a walk with exactly k edges that ends at v (starting anywhere)
    vector<vector<long long>> d(n + 1, vector<long long>(n + 1, INF));
    for (int v = 1; v <= n; ++v) d[0][v] = 0;
    for (int k = 1; k <= n; ++k)
        for (const Edge &e : edges)
            if (d[k - 1][e.from] != INF) d[k][e.to] = min(d[k][e.to], d[k - 1][e.from] + e.weight);

    // Karp: mean = min over v (d[n][v] finite) of max over k < n (d[k][v] finite) of (d[n][v] - d[k][v]) / (n - k)
    bool found = false;
    long long best_num = 0, best_den = 1;
    int best_v = 0;
    for (int v = 1; v <= n; ++v) {
        if (d[n][v] == INF) continue;     // no walk with n edges ends at v
        long long hi_num = 0, hi_den = 0;  // k = 0 always counts, since d[0][v] = 0
        for (int k = 0; k < n; ++k) {
            if (d[k][v] == INF) continue;
            long long a = d[n][v] - d[k][v], b = n - k;
            if (hi_den == 0 || (__int128)a * hi_den > (__int128)hi_num * b) hi_num = a, hi_den = b;
        }
        if (!found || (__int128)hi_num * best_den < (__int128)best_num * hi_den) {
            found = true;
            best_num = hi_num, best_den = hi_den, best_v = v;
        }
    }
    if (!found) return {false, 0, 1, {}};  // no walk with n edges at all: the graph is acyclic

    // Walk the optimal n-edge walk into best_v backwards; any cycle on it has the minimum mean.
    vector<int> at(n + 1), by(n + 1);  // at[k] = vertex after k edges, by[k] = edge used as the k-th
    at[n] = best_v;
    for (int k = n; k >= 1; --k) {
        for (int i = 0; i < (int)edges.size(); ++i) {
            const Edge &e = edges[i];
            if (e.to == at[k] && d[k - 1][e.from] != INF && d[k - 1][e.from] + e.weight == d[k][at[k]]) {
                at[k - 1] = e.from, by[k] = i;
                break;
            }
        }
    }
    vector<int> seen(n + 1, -1);  // first repeated vertex on the walk closes a simple cycle
    vector<int> cycle;
    for (int k = 0; k <= n; ++k) {
        if (seen[at[k]] != -1) {
            for (int j = seen[at[k]] + 1; j <= k; ++j) cycle.push_back(by[j]);
            break;
        }
        seen[at[k]] = k;
    }
    long long g = gcd(best_num < 0 ? -best_num : best_num, best_den);
    return {true, best_num / g, best_den / g, cycle};
}

int main() {
    int n, m;
    cin >> n >> m;
    vector<Edge> edges(m);
    for (Edge &e : edges) cin >> e.from >> e.to >> e.weight;
    MeanCycleResult r = min_mean_cycle(n, edges);
    if (!r.has_cycle) {
        cout << "NO CYCLE\n";
        return 0;
    }
    cout << r.num << '/' << r.den << '\n';
    cout << r.cycle_edges.size() << '\n';
    for (size_t i = 0; i < r.cycle_edges.size(); ++i)
        cout << edges[r.cycle_edges[i]].from << (i + 1 < r.cycle_edges.size() ? ' ' : '\n');
    return 0;
}
