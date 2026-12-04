// Template: triangles, 4-cycles and K4s of a simple graph by orienting every edge from lower to higher rank
// Signal: "count / list the triangles", "sum over all triangles", "number of 4-cycles", "cliques of size 3 or 4",
//         n, m up to a few 10^5 (so O(n^3) and "for every edge, intersect the two neighbor lists" are too slow).
// Assumes: vertices 1..n (index 0 unused), edges (u, v) read directly from a 1-based input. SIMPLE graph: no loop
//          and no repeated pair (remove duplicates first, see the topic page).
// Exposes: orient_by_degree(n, edges): out[v] = neighbors u that come after v in the order (deg, id);
//          for_each_triangle(out, f): calls f(a, b, c) once per triangle, a before b before c in the order;
//          count_4cycles(n, edges): the number of 4-cycles (each counted once, in long long);
//          degeneracy_order(n, edges, k): the peeling order (always remove a vertex of minimum degree) and the
//          degeneracy k; orient_by_order(n, edges, order): out[v] = neighbors removed after v (at most k each);
//          count_k4(out): the number of K4s for an acyclic orientation (use the degeneracy orientation);
//          count_triangles_bitset(n, adj): dense graphs given as an adjacency matrix, O(n^3 / 64).
// Complexity: orient O(n + m); for_each_triangle O(m sqrt m) (every out-degree is at most sqrt(2m));
//             count_4cycles O(n + m sqrt m) after sorting the lists; degeneracy_order O((n + m) log n);
//             count_k4 O(m k^2) with the degeneracy orientation; count_triangles_bitset O(n^3 / 64). Memory O(n + m).
// Main trap: orient by (degree, id), not by id alone (a hub in the middle of the id order makes it O(n m));
//            duplicate edges count triangles twice; sums of products overflow int.
// Demo input: n m, then m edges u v. Demo output: triangles, 4-cycles, K4s, degeneracy.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/triangle-counting/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/triangle-counting/enumeratetriangles/

#include <algorithm>
#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

vector<vector<int>> orient_by_degree(int n, const vector<pair<int, int>>& edges) {
    vector<int> deg(n + 1, 0);
    for (auto [u, v] : edges) ++deg[u], ++deg[v];
    auto before = [&](int u, int v) { return deg[u] < deg[v] || (deg[u] == deg[v] && u < v); };
    vector<vector<int>> out(n + 1);
    for (auto [u, v] : edges) {
        if (before(u, v)) out[u].push_back(v);
        else out[v].push_back(u);
    }
    return out;
}

template <class F>
void for_each_triangle(const vector<vector<int>>& out, F&& f) {
    int n = static_cast<int>(out.size()) - 1;
    vector<char> mark(n + 1, 0);
    for (int a = 1; a <= n; ++a) {
        for (int c : out[a]) mark[c] = 1;
        for (int b : out[a])
            for (int c : out[b])
                if (mark[c]) f(a, b, c);
        for (int c : out[a]) mark[c] = 0;
    }
}

long long count_4cycles(int n, const vector<pair<int, int>>& edges) {
    vector<int> deg(n + 1, 0);
    for (auto [u, v] : edges) ++deg[u], ++deg[v];
    vector<int> order(n), rk(n + 1, 0);
    for (int i = 0; i < n; ++i) order[i] = i + 1;
    sort(order.begin(), order.end(), [&](int u, int v) { return deg[u] < deg[v] || (deg[u] == deg[v] && u < v); });
    for (int i = 0; i < n; ++i) rk[order[i]] = i;
    vector<vector<int>> adj(n + 1);
    for (auto [u, v] : edges) adj[u].push_back(v), adj[v].push_back(u);
    for (int v = 1; v <= n; ++v)
        sort(adj[v].begin(), adj[v].end(), [&](int a, int b) { return rk[a] < rk[b]; });
    vector<long long> cnt(n + 1, 0);
    long long total = 0;
    for (int v = 1; v <= n; ++v) {             // v = the highest vertex of the cycle
        for (int u : adj[v]) {
            if (rk[u] >= rk[v]) break;
            for (int w : adj[u]) {
                if (rk[w] >= rk[v]) break;
                total += cnt[w]++;              // pairs of paths v-u-w with the same end w
            }
        }
        for (int u : adj[v]) {
            if (rk[u] >= rk[v]) break;
            for (int w : adj[u]) {
                if (rk[w] >= rk[v]) break;
                cnt[w] = 0;
            }
        }
    }
    return total;
}

vector<int> degeneracy_order(int n, const vector<pair<int, int>>& edges, int& k) {
    vector<vector<int>> adj(n + 1);
    for (auto [u, v] : edges) adj[u].push_back(v), adj[v].push_back(u);
    vector<int> deg(n + 1);
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;
    for (int v = 1; v <= n; ++v) deg[v] = static_cast<int>(adj[v].size()), pq.push({deg[v], v});
    vector<char> removed(n + 1, 0);
    vector<int> order;
    k = 0;
    while (!pq.empty()) {
        auto [d, v] = pq.top();
        pq.pop();
        if (removed[v] || d != deg[v]) continue;  // stale entry
        removed[v] = 1;
        order.push_back(v);
        k = max(k, d);
        for (int u : adj[v])
            if (!removed[u]) pq.push({--deg[u], u});
    }
    return order;
}

vector<vector<int>> orient_by_order(int n, const vector<pair<int, int>>& edges, const vector<int>& order) {
    vector<int> pos(n + 1);
    for (int i = 0; i < n; ++i) pos[order[i]] = i;
    vector<vector<int>> out(n + 1);
    for (auto [u, v] : edges) {
        if (pos[u] < pos[v]) out[u].push_back(v);
        else out[v].push_back(u);
    }
    return out;
}

long long count_k4(const vector<vector<int>>& out) {
    int n = static_cast<int>(out.size()) - 1;
    vector<int> inA(n + 1, 0), inAB(n + 1, 0);
    int stampA = 0, stampAB = 0;
    long long total = 0;
    vector<int> common;
    for (int a = 1; a <= n; ++a) {
        ++stampA;
        for (int x : out[a]) inA[x] = stampA;
        for (int b : out[a]) {
            ++stampAB;
            common.clear();
            for (int c : out[b])
                if (inA[c] == stampA) inAB[c] = stampAB, common.push_back(c);
            for (int c : common)
                for (int d : out[c])
                    if (inAB[d] == stampAB) ++total;  // a, b, c, d pairwise adjacent
        }
    }
    return total;
}

long long count_triangles_bitset(int n, const vector<vector<int>>& adj) {
    int W = (n + 1 + 63) / 64;                      // bit v of row u is adj[u][v], vertices 1..n
    vector<vector<unsigned long long>> row(n + 1, vector<unsigned long long>(W, 0));
    for (int u = 1; u <= n; ++u)
        for (int v = 1; v <= n; ++v)
            if (adj[u][v]) row[u][v >> 6] |= 1ULL << (v & 63);
    long long three_times = 0;
    for (int u = 1; u <= n; ++u)
        for (int v = u + 1; v <= n; ++v)
            if (adj[u][v])
                for (int w = 0; w < W; ++w) three_times += __builtin_popcountll(row[u][w] & row[v][w]);
    return three_times / 3;                         // every triangle is seen from each of its 3 edges
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<pair<int, int>> edges(m);
    for (auto& [u, v] : edges) cin >> u >> v;
    long long triangles = 0;
    for_each_triangle(orient_by_degree(n, edges), [&](int, int, int) { ++triangles; });
    int k = 0;
    vector<int> order = degeneracy_order(n, edges, k);
    cout << triangles << ' ' << count_4cycles(n, edges) << ' ' << count_k4(orient_by_order(n, edges, order)) << ' '
         << k << '\n';
    return 0;
}
