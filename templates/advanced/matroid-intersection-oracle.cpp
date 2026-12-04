// Template: matroid intersection with independence oracles (largest, and maximum-weight, common independent set)
// Signal: one explicit ground set, two "independence" rules that are both matroids (one per group, forest,
//         linearly independent, at most c per color, ...), and the answer is a largest (or heaviest) set
//         independent in both.
// Assumes: ground set 0..n-1 (0-based), n small or medium (each round makes O(n * r) oracle calls);
//          independent1 / independent2 decide independence of a subset given as a list of ids, and both
//          really are matroids (subsets of independent sets are independent, plus the exchange property).
// Exposes: build_exchange(in_set, independent1, independent2) (the exchange graph of the current set),
//          matroid_intersection_maximum(n, independent1, independent2) (ids of a largest common independent set),
//          weighted_matroid_intersection(n, w, independent1, independent2) (best[k] = maximum weight with
//          exactly k elements for k = 0..r, and a heaviest set of the largest size r).
// Complexity: r rounds; each builds the graph with O(n * r) oracle calls on sets of size <= r + 1:
//             O(n r^2 (n + T)) unweighted; the weighted version adds Bellman-Ford, O(n^2 r) per round.
// Main trap: augmenting along a path with a shortcut (a recursive DFS path, say) instead of a BFS shortest path
//            (least weight, then fewest nodes, in the weighted version): the toggled set can lose independence.
// Demo input: none (edges (0,0), (0,1), (1,0) of a bipartite graph; both matroids "one edge per endpoint").
// Demo output: "2" then "1 2" (a maximum matching as a matroid intersection).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/matroid-intersection/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/matroid-intersection/c11xu/

#include <climits>
#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

using IndependentOracle = function<bool(const vector<int>&)>;

vector<int> enumerate_subset(const vector<char>& in_set) {
    vector<int> subset;
    for (int id = 0; id < (int)in_set.size(); ++id)
        if (in_set[id]) subset.push_back(id);
    return subset;
}

// Exchange graph of a common independent set Y (in_set): nodes are the elements.
//   src[x]: x not in Y and Y + x independent in M1;   dst[x]: x not in Y and Y + x independent in M2;
//   arc y -> x if Y - y + x is independent in M1;     arc x -> y if Y - y + x is independent in M2.
struct Exchange {
    vector<vector<int>> adj;
    vector<char> src, dst;
};

Exchange build_exchange(const vector<char>& in_set, const IndependentOracle& independent1, const IndependentOracle& independent2) {
    int n = in_set.size();
    Exchange g{vector<vector<int>>(n), vector<char>(n, 0), vector<char>(n, 0)};
    vector<int> cur = enumerate_subset(in_set);
    for (int x = 0; x < n; ++x) {
        if (in_set[x]) continue;
        vector<int> grown = cur;
        grown.push_back(x);
        g.src[x] = independent1(grown);
        g.dst[x] = independent2(grown);
        for (size_t j = 0; j < cur.size(); ++j) {
            int y = cur[j];
            vector<int> swapped = grown;
            swapped.erase(swapped.begin() + j);  // Y - y + x
            if (independent1(swapped)) g.adj[y].push_back(x);
            if (independent2(swapped)) g.adj[x].push_back(y);
        }
    }
    return g;
}

vector<int> matroid_intersection_maximum(int n, const IndependentOracle& independent1, const IndependentOracle& independent2) {
    vector<char> in_set(n, 0);
    while (true) {
        Exchange g = build_exchange(in_set, independent1, independent2);
        vector<int> par(n, -2);  // -2: not reached, -1: a start (src)
        queue<int> q;
        for (int x = 0; x < n; ++x)
            if (g.src[x]) par[x] = -1, q.push(x);
        int end = -1;
        while (!q.empty()) {  // BFS: the first dst popped ends a shortest src -> dst path
            int u = q.front();
            q.pop();
            if (g.dst[u]) { end = u; break; }
            for (int v : g.adj[u])
                if (par[v] == -2) par[v] = u, q.push(v);
        }
        if (end == -1) return enumerate_subset(in_set);  // no path: Y is a largest common independent set
        for (int v = end; v != -1; v = par[v]) in_set[v] ^= 1;  // add the outside nodes, remove the inside ones
    }
}

struct WeightedResult {
    vector<long long> best;  // best[k] = maximum weight of a common independent set with exactly k elements
    vector<int> set;         // a heaviest common independent set of the largest size
};

WeightedResult weighted_matroid_intersection(int n, const vector<long long>& w, const IndependentOracle& independent1,
                                             const IndependentOracle& independent2) {
    vector<char> in_set(n, 0);
    WeightedResult res{{0}, {}};
    const pair<long long, int> INF = {LLONG_MAX, INT_MAX};
    while (true) {
        Exchange g = build_exchange(in_set, independent1, independent2);
        // node length: -w(x) outside Y, +w(y) inside; shortest path by (length, number of nodes)
        auto len = [&](int v) { return in_set[v] ? w[v] : -w[v]; };
        vector<pair<long long, int>> dist(n, INF);
        vector<int> par(n, -1);
        for (int x = 0; x < n; ++x)
            if (g.src[x]) dist[x] = {len(x), 1};
        for (int round = 0; round < n; ++round) {  // Bellman-Ford: no negative cycle when Y is a heaviest k-set
            bool changed = false;
            for (int u = 0; u < n; ++u) {
                if (dist[u] == INF) continue;
                for (int v : g.adj[u]) {
                    pair<long long, int> cand = {dist[u].first + len(v), dist[u].second + 1};
                    if (cand < dist[v]) dist[v] = cand, par[v] = u, changed = true;
                }
            }
            if (!changed) break;
        }
        int end = -1;
        for (int x = 0; x < n; ++x)
            if (g.dst[x] && dist[x] != INF && (end == -1 || dist[x] < dist[end])) end = x;
        if (end == -1) break;
        for (int v = end; v != -1; v = par[v]) in_set[v] ^= 1;
        res.best.push_back(res.best.back() - dist[end].first);
    }
    res.set = enumerate_subset(in_set);
    return res;
}

int main() {
    // a maximum bipartite matching: elements are edges, each matroid allows one edge per endpoint on its side
    vector<pair<int, int>> edges = {{0, 0}, {0, 1}, {1, 0}};
    auto one_per = [&](int side) {
        return [&, side](const vector<int>& s) {
            vector<int> used(2, 0);
            for (int id : s) {
                int v = side == 0 ? edges[id].first : edges[id].second;
                if (used[v]++) return false;
            }
            return true;
        };
    };
    vector<int> chosen = matroid_intersection_maximum((int)edges.size(), one_per(0), one_per(1));
    cout << chosen.size() << '\n';
    for (size_t i = 0; i < chosen.size(); ++i) cout << chosen[i] << " \n"[i + 1 == chosen.size()];
    return 0;
}
