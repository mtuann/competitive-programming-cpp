// Brute force for VNOJ VOSTRIP: exhaustive search over path decompositions, memoised on the
// remaining edge counts. The first edge that still has a positive count must be covered by some
// tour, so try every simple path through it whose edges all have positive counts, subtract 1 on
// the path and recurse. Small inputs only (n <= 7, counts <= 3).
#include <algorithm>
#include <iostream>
#include <map>
#include <vector>
using namespace std;

int n;
vector<vector<int>> path_edges;  // edge ids of every simple path (one entry per unordered pair)
map<vector<long long>, long long> memo;

long long solve(vector<long long> &w) {
    int first = -1;
    for (int e = 0; e < n - 1; ++e)
        if (w[e] > 0) { first = e; break; }
    if (first == -1) return 0;
    auto it = memo.find(w);
    if (it != memo.end()) return it->second;
    long long best = 1LL << 60;
    for (const auto &p : path_edges) {
        if (find(p.begin(), p.end(), first) == p.end()) continue;
        bool ok = true;
        for (int e : p) ok = ok && w[e] > 0;
        if (!ok) continue;
        for (int e : p) --w[e];
        best = min(best, 1 + solve(w));
        for (int e : p) ++w[e];
    }
    return memo[w] = best;
}

int main() {
    cin >> n;
    vector<vector<pair<int, int>>> adj(n + 1);
    vector<long long> w(max(0, n - 1));
    for (int e = 0; e < n - 1; ++e) {
        int u, v;
        cin >> u >> v >> w[e];
        adj[u].push_back({v, e});
        adj[v].push_back({u, e});
    }
    // path from a to every b > a: DFS from a keeping the edge stack.
    for (int a = 1; a <= n; ++a) {
        vector<int> stack_edges;
        auto dfs = [&](auto &&self, int u, int parent) -> void {
            if (u > a) path_edges.push_back(stack_edges);
            for (auto [v, e] : adj[u]) {
                if (v == parent) continue;
                stack_edges.push_back(e);
                self(self, v, u);
                stack_edges.pop_back();
            }
        };
        dfs(dfs, a, 0);
    }
    cout << solve(w) << '\n';
    return 0;
}
