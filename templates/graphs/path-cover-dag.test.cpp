// Stress test: min_path_cover vs a brute force on random DAGs, vertices 1..n.
// Claims checked: (1) paths is a partition of 1..n into paths whose consecutive vertices are edges of the DAG;
// (2) nxt / prv agree with paths; (3) the number of paths equals the brute-force minimum (every way to give each
// vertex at most one successor and one predecessor); (4) the worked example of the page needs 2 paths and a
// re-route; (5) n = 150, m = 6000 (Luogu P2764 limits) and a chain of 10^4 vertices with all chords to the end run fast.
#define main template_demo_main
#include "path-cover-dag.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

static mt19937_64 rng(2764);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

// Brute force: choose for u = 1..n a successor (or none) so that no vertex gets two predecessors; maximise edges.
static int best_edges(int u, int n, const vector<vector<int>> &adj, vector<char> &taken) {
    if (u > n) return 0;
    int best = best_edges(u + 1, n, adj, taken);
    for (int v : adj[u]) {
        if (taken[v]) continue;
        taken[v] = 1;
        best = max(best, 1 + best_edges(u + 1, n, adj, taken));
        taken[v] = 0;
    }
    return best;
}

static void check(int n, const vector<vector<int>> &adj, bool brute = true) {
    PathCover r = min_path_cover(adj);
    vector<int> seen(n + 1, 0);
    for (const auto &p : r.paths) {
        assert(!p.empty());
        assert(r.prv[p[0]] == 0 && r.nxt[p.back()] == 0);
        for (size_t i = 0; i < p.size(); ++i) {
            assert(1 <= p[i] && p[i] <= n && !seen[p[i]]);
            seen[p[i]] = 1;
            if (i + 1 < p.size()) {
                assert(find(adj[p[i]].begin(), adj[p[i]].end(), p[i + 1]) != adj[p[i]].end());
                assert(r.nxt[p[i]] == p[i + 1] && r.prv[p[i + 1]] == p[i]);
            }
        }
    }
    for (int v = 1; v <= n; ++v) assert(seen[v]);
    if (brute) {
        vector<char> taken(n + 1, 0);
        assert(static_cast<int>(r.paths.size()) == n - best_edges(1, n, adj, taken));
    }
}

static vector<vector<int>> random_dag(int n, int m) {
    vector<int> lab(n + 1);
    iota(lab.begin(), lab.end(), 0);
    shuffle(lab.begin() + 1, lab.end(), rng);  // hidden order lab[1], ..., lab[n]
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m && n >= 2; ++i) {
        int a = rnd(1, n - 1), b = rnd(a + 1, n);
        adj[lab[a]].push_back(lab[b]);
    }
    return adj;
}

int main() {
    // The page's worked example: 1->2, 2->5, 2->3, 4->5, 5->6 (Kuhn re-routes 2 from 5 to 3 when 4 arrives).
    {
        vector<vector<int>> adj(7);
        adj[1] = {2}, adj[2] = {5, 3}, adj[4] = {5}, adj[5] = {6};
        PathCover r = min_path_cover(adj);
        assert(r.paths == (vector<vector<int>>{{1, 2, 3}, {4, 5, 6}}));
        check(6, adj);
    }
    for (int t = 0; t < 3000; ++t) {
        int n = rnd(1, 9), m = rnd(0, 16);
        check(n, random_dag(n, m));
    }
    for (int t = 0; t < 20; ++t) check(150, random_dag(150, 6000), false);
    {
        int n = 10000;
        vector<vector<int>> adj(n + 1);
        for (int v = 1; v < n; ++v) adj[v].push_back(n), adj[v].push_back(v + 1);  // chord to n first
        PathCover r = min_path_cover(adj);
        assert(r.paths.size() == 1);
        check(n, adj, false);
    }
    cout << "path-cover-dag: all tests passed\n";
    return 0;
}
