// Vertex Cover Of Size At Most k (the Parameterized Algorithms page's own problem; no judge has this exact task).
// Input: n m k, then m lines "u v" (1 <= u, v <= n, u != v; an edge may repeat). Limits: 1 <= n <= 2e5,
// 0 <= m <= 2e5, 0 <= k <= 20.
// Output: "-1" if every vertex cover has more than k vertices; otherwise the size s <= k of some cover on the first
// line and its s distinct vertices on the second (any order, any valid cover; an empty line when s = 0).
// Solution: Buss kernel (a vertex of degree > k is forced; then more than k^2 edges means no), then the bounded
// search tree on the first uncovered edge: O(k (n + m) + m log m + 2^k k^2).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/parameterized-algorithms/

#include <algorithm>
#include <cstdio>
#include <optional>
#include <utility>
#include <vector>

using namespace std;

// Buss kernel. Rule 1: a vertex with more than k distinct neighbors is in every cover of size <= k (otherwise all
// its > k neighbors are). Repeat while it applies (k drops, so new vertices can qualify). Rule 2: afterwards every
// vertex has degree <= k, so k vertices cover at most k^2 edges: more edges left means "no".
bool buss_kernel(int n, vector<pair<int, int>>& edges, int& k, vector<int>& forced) {
    for (auto& [u, v] : edges)
        if (u > v) swap(u, v);
    sort(edges.begin(), edges.end());
    edges.erase(unique(edges.begin(), edges.end()), edges.end());
    vector<vector<int>> adj(n + 1);
    for (auto [u, v] : edges) adj[u].push_back(v), adj[v].push_back(u);
    vector<int> deg(n + 1);
    vector<char> gone(n + 1, 0);
    for (int v = 1; v <= n; ++v) deg[v] = (int)adj[v].size();
    for (bool changed = true; changed;) {
        changed = false;
        for (int v = 1; v <= n; ++v)
            if (!gone[v] && deg[v] > k) {
                if (k == 0) return false;            // an edge remains and the budget is spent
                gone[v] = 1, forced.push_back(v), --k, changed = true;
                for (int w : adj[v])
                    if (!gone[w]) --deg[w];          // the edge v-w is covered now
            }
    }
    vector<pair<int, int>> rest;
    for (auto [u, v] : edges)
        if (!gone[u] && !gone[v]) rest.push_back({u, v});
    edges.swap(rest);
    return (long long)edges.size() <= (long long)k * k;
}

// Bounded search tree: the first edge (from position i) that is still uncovered needs one of its two ends.
// Each branch spends one unit of budget, so the tree has at most 2^k leaves. Edges before i stay covered, because
// a branch only adds vertices.
bool branch(const vector<pair<int, int>>& e, size_t i, int k, vector<char>& in, vector<int>& pick) {
    while (i < e.size() && (in[e[i].first] || in[e[i].second])) ++i;
    if (i == e.size()) return true;                  // every edge is covered
    if (k == 0) return false;                        // an uncovered edge and no budget
    for (int x : {e[i].first, e[i].second}) {
        in[x] = 1, pick.push_back(x);
        if (branch(e, i + 1, k - 1, in, pick)) return true;
        in[x] = 0, pick.pop_back();
    }
    return false;
}

optional<vector<int>> vertex_cover_at_most_k(int n, vector<pair<int, int>> edges, int k) {
    vector<int> cover;
    if (!buss_kernel(n, edges, k, cover)) return nullopt;
    vector<char> in(n + 1, 0);
    vector<int> pick;
    if (!branch(edges, 0, k, in, pick)) return nullopt;
    cover.insert(cover.end(), pick.begin(), pick.end());
    sort(cover.begin(), cover.end());
    return cover;
}

int main() {
    int n, m, k;
    if (scanf("%d %d %d", &n, &m, &k) != 3) return 0;
    vector<pair<int, int>> edges(m);
    for (auto& [u, v] : edges)
        if (scanf("%d %d", &u, &v) != 2) return 0;
    auto c = vertex_cover_at_most_k(n, edges, k);
    if (!c) {
        puts("-1");
        return 0;
    }
    printf("%d\n", (int)c->size());
    for (size_t i = 0; i < c->size(); ++i) printf("%d%c", (*c)[i], i + 1 == c->size() ? '\n' : ' ');
    if (c->empty()) puts("");
    return 0;
}
