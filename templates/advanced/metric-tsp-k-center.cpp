// Template: metric TSP 2-approximation (MST doubling with shortcuts), 2-opt improvement, greedy k-center 2-approximation
// Signal: "visit every point and return, minimize the length" with n far beyond Held-Karp (n > 20) and a judge that
//         accepts any tour or scores its length; "open k centers, minimize the largest distance to the nearest
//         center" (k-center). Both are NP-hard; these give a tour <= 2 OPT and a radius <= 2 OPT.
// Assumes: a METRIC (d(i, i) = 0, symmetric, triangle inequality), given as a callable dist(i, j) on vertices 0..n-1
//          (Euclidean points, a distance matrix, shortest-path distances); n >= 1, 1 <= k <= n.
// Exposes: mst_doubling_tour(n, dist) -> a permutation of 0..n-1 (preorder of a Prim MST from vertex 0);
//          tour_length(tour, dist); two_opt(tour, dist, max_passes) improves a tour in place (never makes it longer);
//          k_center_greedy(n, k, dist) -> {centers, radius} (farthest-first traversal from vertex 0).
// Complexity: O(n^2) time and O(n) memory for the tour and for k-center (dist called O(n^2) / O(n k) times);
//             2-opt O(n^2) per pass.
// Main trap: the bounds need the triangle inequality (without it no constant factor is possible for TSP); the
//            shortcut tour is the PREORDER, not the order in which Prim adds vertices; 2-opt has no guarantee alone.
// Demo input: n, then n lines "x y" (reals). Demo output: the MST-doubling tour after 2-opt, one index per line.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/metric-tsp-k-center/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/metric-tsp-k-center/tsp/

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <limits>
#include <utility>
#include <vector>

using namespace std;

// Prim on the complete graph in O(n^2), then a DFS preorder of the tree: the Euler tour of the doubled MST with
// repeated vertices skipped ("shortcuts"). Length <= 2 * MST <= 2 * OPT by the triangle inequality.
template <class D> vector<int> mst_doubling_tour(int n, D dist) {
    const double INF = numeric_limits<double>::infinity();
    vector<double> key(n, INF);
    vector<int> par(n, -1);
    vector<bool> in(n, false);
    vector<vector<int>> child(n);
    key[0] = 0;
    for (int it = 0; it < n; ++it) {
        int v = -1;
        for (int i = 0; i < n; ++i)
            if (!in[i] && (v < 0 || key[i] < key[v])) v = i;
        in[v] = true;
        if (par[v] >= 0) child[par[v]].push_back(v);
        for (int i = 0; i < n; ++i)
            if (!in[i]) {
                double w = dist(v, i);
                if (w < key[i]) key[i] = w, par[i] = v;
            }
    }
    vector<int> tour, st = {0};
    while (!st.empty()) {           // iterative preorder (no deep recursion on a path-shaped tree)
        int v = st.back();
        st.pop_back();
        tour.push_back(v);
        for (int j = (int)child[v].size() - 1; j >= 0; --j) st.push_back(child[v][j]);
    }
    return tour;
}

template <class D> double tour_length(const vector<int>& t, D dist) {
    double s = 0;
    for (size_t i = 0; i < t.size(); ++i) s += dist(t[i], t[(i + 1) % t.size()]);
    return s;
}

// 2-opt: replace edges (a, b), (c, d) by (a, c), (b, d) when shorter, reversing the segment b..c. Local search only.
template <class D> void two_opt(vector<int>& t, D dist, int max_passes = 50) {
    int n = t.size();
    for (int pass = 0; pass < max_passes; ++pass) {
        bool improved = false;
        for (int i = 0; i + 1 < n; ++i)
            for (int j = i + 2; j < n; ++j) {
                int a = t[i], b = t[i + 1], c = t[j], d = t[(j + 1) % n];
                if (a == d) continue;
                if (dist(a, c) + dist(b, d) < dist(a, b) + dist(c, d) - 1e-9) {
                    reverse(t.begin() + i + 1, t.begin() + j + 1);
                    improved = true;
                }
            }
        if (!improved) break;
    }
}

// Farthest-first traversal (Gonzalez): start at vertex 0, repeatedly open the vertex farthest from the open centers.
// radius = the largest distance from a vertex to its nearest center, <= 2 * OPT.
template <class D> pair<vector<int>, double> k_center_greedy(int n, int k, D dist) {
    vector<int> centers = {0};
    vector<bool> open(n, false);
    vector<double> near(n);
    open[0] = true;
    for (int i = 0; i < n; ++i) near[i] = dist(0, i);
    while ((int)centers.size() < k) {
        int far = -1;                    // farthest vertex that is not a center yet (duplicates have distance 0)
        for (int i = 0; i < n; ++i)
            if (!open[i] && (far < 0 || near[i] > near[far])) far = i;
        centers.push_back(far), open[far] = true;
        for (int i = 0; i < n; ++i) near[i] = min(near[i], dist(far, i));
    }
    return {centers, *max_element(near.begin(), near.end())};
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<double> x(n), y(n);
    for (int i = 0; i < n; ++i) scanf("%lf %lf", &x[i], &y[i]);
    auto dist = [&](int i, int j) { return hypot(x[i] - x[j], y[i] - y[j]); };
    vector<int> tour = mst_doubling_tour(n, dist);
    two_opt(tour, dist);
    for (int v : tour) printf("%d\n", v);
    return 0;
}
