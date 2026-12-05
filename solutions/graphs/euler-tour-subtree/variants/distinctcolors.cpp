// Problem: Distinct Colors
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1139/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu-on-tree/distinctcolors/
// Idea: Euler tour + offline distinct values in ranges. A preorder numbers the vertices so that the subtree of v is
// the contiguous range [tin[v], tin[v] + sz[v] - 1] of the tour array col[0..n-1]. The question becomes "how many
// distinct values in a range", answered offline: sort the ranges by right end, sweep the tour, and keep a 1 in a
// Fenwick tree only at the LAST position seen so far of each color; the answer is the sum over [l, r].
// Vertices 1..n are read directly; tour positions 0..n-1, Fenwick positions 1..n. O(n log n) time, O(n) memory.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> color(n + 1);
    for (int v = 1; v <= n; ++v) scanf("%d", &color[v]);
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        scanf("%d %d", &a, &b);
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    vector<int> vals(color.begin() + 1, color.end());          // compress colors to 0..k-1
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    for (int v = 1; v <= n; ++v) color[v] = int(lower_bound(vals.begin(), vals.end(), color[v]) - vals.begin());

    vector<int> tin(n + 1), sz(n + 1, 1), parent(n + 1, 0), col(n), order, st = {1};
    while (!st.empty()) {                                       // iterative preorder from the root 1
        int u = st.back();
        st.pop_back();
        tin[u] = (int)order.size();
        order.push_back(u);
        col[tin[u]] = color[u];
        for (int v : adj[u])
            if (v != parent[u]) parent[v] = u, st.push_back(v);
    }
    for (int i = n - 1; i > 0; --i) sz[parent[order[i]]] += sz[order[i]];

    vector<int> byRight(n);                                     // vertices sorted by the right end of their range
    for (int v = 1; v <= n; ++v) byRight[v - 1] = v;
    sort(byRight.begin(), byRight.end(), [&](int a, int b) { return tin[a] + sz[a] < tin[b] + sz[b]; });

    vector<int> bit(n + 1, 0), last(vals.size(), -1), ans(n + 1);
    auto add = [&](int i, int d) { for (++i; i <= n; i += i & -i) bit[i] += d; };   // tour position i -> i + 1
    auto prefix = [&](int i) { int s = 0; for (++i; i > 0; i -= i & -i) s += bit[i]; return s; };
    int pos = -1;
    for (int v : byRight) {
        int r = tin[v] + sz[v] - 1, l = tin[v];
        while (pos < r) {                                       // extend the sweep to position r
            ++pos;
            int c = col[pos];
            if (last[c] != -1) add(last[c], -1);               // only the last occurrence of c keeps its 1
            last[c] = pos;
            add(pos, 1);
        }
        ans[v] = prefix(r) - (l > 0 ? prefix(l - 1) : 0);
    }
    for (int v = 1; v <= n; ++v) printf("%d%c", ans[v], v == n ? '\n' : ' ');
    return 0;
}
