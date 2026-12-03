// Problem: Travelling Salesperson 2D
// Judge: Kattis (scored: 0.02^x per test, x = (Val - Opt) / (Naive - Opt), Naive = nearest-neighbour greedy)
// Source URL: https://open.kattis.com/problems/tsp
// Topic: advanced, metric TSP approximation (MST doubling with shortcuts, then 2-opt)
// Idea: a preorder walk of a minimum spanning tree visits every point and is at most 2 MST <= 2 OPT long (the
// triangle inequality pays for every shortcut); 2-opt then removes crossings and usually lands within a few
// percent of OPT. Any permutation is accepted; the score depends on the length.
// Limits: 1 <= N <= 1000, real coordinates with |x|, |y| <= 1e6; 2 s. Distances on the judge are rounded to the
// nearest integer; this solution optimises the exact Euclidean length.

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <limits>
#include <string>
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

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<double> x(n), y(n);
    for (int i = 0; i < n; ++i) scanf("%lf %lf", &x[i], &y[i]);
    vector<double> d((size_t)n * n);   // 8 MB at n = 1000: cheaper than hypot in the 2-opt loop
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) d[(size_t)i * n + j] = hypot(x[i] - x[j], y[i] - y[j]);
    auto dist = [&](int i, int j) { return d[(size_t)i * n + j]; };
    vector<int> tour = mst_doubling_tour(n, dist);
    two_opt(tour, dist, 30);
    string out;
    for (int v : tour) out += to_string(v) + '\n';
    fputs(out.c_str(), stdout);
    return 0;
}
