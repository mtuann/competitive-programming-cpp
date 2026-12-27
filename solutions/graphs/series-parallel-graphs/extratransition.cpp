// Problem: Extra Transition (ICPC Asia Pacific Championship 2026, Problem G)
// Judge: Codeforces
// Source URL: https://codeforces.com/contest/2206/problem/G
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/series-parallel-graphs/extratransition/
// Topic: series-parallel graphs (reductions with terminals 1 and n; pairs on one maximal chain)
// Task: a connected simple graph with levels 1..n. It is "well-designed" when every level lies on a simple path from 1
//       to n and no two inner levels are met in both orders. Print "bad", or the sum of w_i * w_j over the
//       non-adjacent pairs whose extra edge keeps the graph well-designed.
// Idea: well-designed = series-parallel with terminals 1 and n. Reduce: a vertex of degree 2 (never 1 or n) becomes an
//       edge between its two neighbors, parallel edges are merged. An extra edge u - v is allowed exactly when u and v
//       lie on one maximal chain x - v1 - ... - vk - y of the reduction (ends included). On a chain, two positions that
//       are not consecutive and not both ends are never adjacent and belong to this chain only: count them when the
//       chain is closed. A pair of ends (x, y) is counted when the edge x - y of the reduced graph stops growing, once
//       for all the chains merged into it, and only when x - y is not an input edge.
// Complexity: O(m log n) time, O(n + m) memory. The sum is at most (2 * 10^5 * 5000)^2 / 2 = 5 * 10^17: long long.
#include <iostream>
#include <iterator>
#include <map>
#include <string>
#include <vector>
using namespace std;

struct Edge {               // the edge x - y of the reduced graph stands for a part of the input
    long long sum = 0;      // chain only: sum of w over the inner vertices v1..vk
    long long sq = 0;       // chain only: sum of w^2 over the inner vertices
    long long next = 0;     // chain only: sum of w * w over consecutive vertices, the ends x and y included
    bool chain = false;     // made by a series reduction and not merged yet
    bool direct = false;    // x - y is an input edge
};

string solve(int n, const vector<long long> &w, const vector<pair<int, int>> &edges) {
    vector<map<int, Edge>> adj(n + 1);  // both copies adj[x][y], adj[y][x] are kept equal
    long long ans = 0;
    // the chain x - v1 - ... - vk - y is complete: count its pairs, except consecutive ones and the two ends
    auto close = [&](const Edge &e, int x, int y) {
        if (!e.chain) return;
        long long s = e.sum + w[x] + w[y], q = e.sq + w[x] * w[x] + w[y] * w[y];
        ans += (s * s - q) / 2 - e.next - w[x] * w[y];
    };
    // the edge x - y takes part in a series reduction (or is the last edge): as a piece of a longer chain
    auto piece = [&](Edge e, int x, int y) {
        if (e.chain) return e;                 // the chain goes on
        if (!e.direct) ans += w[x] * w[y];     // merged chains only: the pair of ends (x, y), counted once
        Edge r;
        r.next = w[x] * w[y];
        return r;
    };
    vector<int> st;
    auto add = [&](int x, int y, Edge e) {
        auto it = adj[x].find(y);
        if (it != adj[x].end()) {  // parallel reduction
            close(it->second, x, y), close(e, x, y);
            Edge r;
            r.direct = it->second.direct || e.direct;
            e = r;
        }
        adj[x][y] = adj[y][x] = e;
        for (int z : {x, y})
            if (z != 1 && z != n && adj[z].size() == 2) st.push_back(z);
    };
    for (auto [a, b] : edges) {
        Edge e;
        e.direct = true;
        add(a, b, e);
    }
    int alive = n;
    while (!st.empty()) {
        int v = st.back();
        st.pop_back();
        if (adj[v].size() != 2) continue;  // already removed, or its degree has changed
        auto [x, e1] = *adj[v].begin();
        auto [y, e2] = *next(adj[v].begin());
        Edge a = piece(e1, x, v), b = piece(e2, v, y), e;
        e.sum = a.sum + b.sum + w[v];
        e.sq = a.sq + b.sq + w[v] * w[v];
        e.next = a.next + b.next;
        e.chain = true;
        adj[v].clear(), adj[x].erase(v), adj[y].erase(v), --alive;
        add(x, y, e);
    }
    if (alive != 2 || adj[1].size() != 1) return "bad";
    const Edge &root = adj[1].begin()->second;
    close(root, 1, n);
    if (!root.direct) ans += w[1] * w[n];
    return to_string(ans);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    cin >> t;
    while (t--) {
        int n, m;
        cin >> n >> m;
        vector<long long> w(n + 1);
        for (int i = 1; i <= n; ++i) cin >> w[i];
        vector<pair<int, int>> edges(m);
        for (auto &[a, b] : edges) cin >> a >> b;
        cout << solve(n, w, edges) << '\n';
    }
    return 0;
}
