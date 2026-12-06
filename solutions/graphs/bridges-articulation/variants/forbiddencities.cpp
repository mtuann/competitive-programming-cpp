// Problem: Forbidden Cities (DFS-tree version, no block-cut tree)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1705
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/bridges-articulation/forbiddencities/
// Limits: 1 <= n <= 1e5, 1 <= m <= 2e5, 1 <= q <= 1e5; the graph is connected; print YES / NO per query.
// Idea: one DFS from city 1 gives tin, tout, low. Removing c splits the graph into pieces that are read off the
// DFS tree: for each child ch of c, the subtree of ch is a piece of its own when c is the root or low[ch] >= tin[c];
// every other vertex (outside c's subtree, or in a child subtree with low[ch] < tin[c]) stays in the "upper" piece.
// piece(x, c) finds the child of c above x by binary search over c's children in tin order. The answer is YES
// iff a != c, b != c and piece(a, c) == piece(b, c). O((n + m) + q log n).
// Cities are 1..n, read directly.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, q;
    cin >> n >> m >> q;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        if (a == b) continue;  // a self-loop never helps to avoid a city
        adj[a].push_back(b);
        adj[b].push_back(a);
    }

    // iterative DFS from city 1: tin, tout (last tin in the subtree), low, children in tin order
    vector<int> tin(n + 1, -1), tout(n + 1), low(n + 1), parent(n + 1, 0), it(n + 1, 0);
    vector<vector<int>> children(n + 1);
    int timer = 0;
    vector<int> st{1};
    tin[1] = low[1] = timer++;
    while (!st.empty()) {
        int v = st.back();
        if (it[v] < (int)adj[v].size()) {
            int to = adj[v][it[v]++];
            if (tin[to] == -1) {
                parent[to] = v;
                children[v].push_back(to);
                tin[to] = low[to] = timer++;
                st.push_back(to);
            } else {
                low[v] = min(low[v], tin[to]);  // also the edge to the parent: harmless for the >= test
            }
            continue;
        }
        st.pop_back();
        tout[v] = timer - 1;
        if (!st.empty()) low[st.back()] = min(low[st.back()], low[v]);
    }

    // the piece of x after deleting c (x != c): 0 = the upper piece, otherwise the child of c that roots it
    auto piece = [&](int x, int c) -> int {
        if (tin[x] < tin[c] || tin[x] > tout[c]) return 0;  // x is outside the subtree of c
        const vector<int> &ch = children[c];
        // the last child with tin <= tin[x]
        int lo = 0, hi = (int)ch.size() - 1;
        while (lo < hi) {
            int mid = (lo + hi + 1) / 2;
            if (tin[ch[mid]] <= tin[x]) lo = mid;
            else hi = mid - 1;
        }
        int child = ch[lo];
        if (c == 1 || low[child] >= tin[c]) return child;  // cut off from everything above c
        return 0;
    };

    string out;
    while (q--) {
        int a, b, c;
        cin >> a >> b >> c;
        bool ok = a != c && b != c && piece(a, c) == piece(b, c);
        out += ok ? "YES\n" : "NO\n";
    }
    cout << out;
    return 0;
}
