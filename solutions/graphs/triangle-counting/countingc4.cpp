// Problem: Counting C4's
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/counting_c4
// Topic: triangle counting, Going Deeper: 4-cycles through the highest vertex (wedge counting, O(m sqrt m))
// Idea: merge parallel edges into one simple edge with a multiplicity mult. Rank the vertices by (degree, id). Every
// 4-cycle has one highest vertex v and an opposite vertex w; both middle vertices u are lower than v. For each v,
// cnt[w] = sum of mult(v,u) * mult(u,w) over the paths v-u-w with u, w lower than v. A copy of the edge v-u on the
// path to w lies on mult(u,w) * (cnt[w] - mult(v,u) * mult(u,w)) cycles with top v and opposite w (the other path
// must use another middle vertex); a copy of u-w lies on mult(v,u) * (the same) cycles. Every cycle and each of
// its four edges is counted exactly once, from its highest vertex.
// Complexity: O(n + m log m + m sqrt m) time, O(n + m) memory; n, m <= 3 * 10^5. Answers need long long:
// four groups of 75 000 parallel edges make 75 000^3 cycles through one edge.

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<pair<int, int>> input(m);
    for (auto& [u, v] : input) {
        cin >> u >> v;
        ++u, ++v;  // the judge numbers vertices 0..n-1; we use 1..n
        if (u > v) swap(u, v);
    }
    // merge parallel edges: simple edge s = {eu[s], ev[s]} with multiplicity mult[s]
    vector<pair<int, int>> sorted_pairs = input;
    sort(sorted_pairs.begin(), sorted_pairs.end());
    vector<int> eu, ev;
    vector<long long> mult;
    for (int i = 0; i < m; ++i) {
        if (i == 0 || sorted_pairs[i] != sorted_pairs[i - 1]) {
            eu.push_back(sorted_pairs[i].first), ev.push_back(sorted_pairs[i].second), mult.push_back(0);
        }
        ++mult.back();
    }
    int s = static_cast<int>(mult.size());
    vector<int> deg(n + 1, 0);
    for (int e = 0; e < s; ++e) ++deg[eu[e]], ++deg[ev[e]];
    vector<int> order(n), rk(n + 1);
    for (int i = 0; i < n; ++i) order[i] = i + 1;
    sort(order.begin(), order.end(), [&](int a, int b) { return deg[a] < deg[b] || (deg[a] == deg[b] && a < b); });
    for (int i = 0; i < n; ++i) rk[order[i]] = i;
    vector<vector<pair<int, int>>> adj(n + 1);  // (neighbor, simple edge id), sorted by the neighbor's rank
    for (int e = 0; e < s; ++e) adj[eu[e]].push_back({ev[e], e}), adj[ev[e]].push_back({eu[e], e});
    for (int v = 1; v <= n; ++v)
        sort(adj[v].begin(), adj[v].end(), [&](auto a, auto b) { return rk[a.first] < rk[b.first]; });

    vector<long long> cnt(n + 1, 0), ans(s, 0);
    for (int v = 1; v <= n; ++v) {
        for (auto [u, e1] : adj[v]) {
            if (rk[u] >= rk[v]) break;
            for (auto [w, e2] : adj[u]) {
                if (rk[w] >= rk[v]) break;
                cnt[w] += mult[e1] * mult[e2];
            }
        }
        for (auto [u, e1] : adj[v]) {
            if (rk[u] >= rk[v]) break;
            for (auto [w, e2] : adj[u]) {
                if (rk[w] >= rk[v]) break;
                long long other = cnt[w] - mult[e1] * mult[e2];  // paths v-u'-w with u' != u
                ans[e1] += mult[e2] * other;
                ans[e2] += mult[e1] * other;
            }
        }
        for (auto [u, e1] : adj[v]) {
            if (rk[u] >= rk[v]) break;
            for (auto [w, e2] : adj[u]) {
                if (rk[w] >= rk[v]) break;
                cnt[w] = 0;
            }
        }
    }
    // map each input edge to its simple edge id by binary search over the sorted distinct pairs
    vector<pair<int, int>> simple(s);
    for (int e = 0; e < s; ++e) simple[e] = {eu[e], ev[e]};
    for (int i = 0; i < m; ++i) {
        int e = static_cast<int>(lower_bound(simple.begin(), simple.end(), input[i]) - simple.begin());
        cout << ans[e] << (i + 1 < m ? ' ' : '\n');
    }
}
