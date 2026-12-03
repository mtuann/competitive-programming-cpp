// Problem: 600E - Lomsat gelral
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/600/E
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-dynamic-merging/lomsatgelral/
// Template: templates/data-structures/segment-tree-merge.cpp (merge only), with the node changed from a count to
//           (largest count of one colour, sum of the colours that reach it).
// Convention: vertices 1..n, root 1, edges read as given; colours in [1, n]; every vertex owns one dynamic tree over [1, n].
// Idea: process vertices children first; the tree of v = its own colour merged with the trees of its children;
//       the answer of v is the "sum of dominating colours" stored at its root.

#include <iostream>
#include <vector>

using namespace std;

struct ColourForest {
    int m;
    vector<int> L, R;
    vector<int> best;       // best[v] = largest count of one colour in the range of node v (0 for the null node)
    vector<long long> sum;  // sum[v] = sum of the colours of that range whose count equals best[v]

    ColourForest(int m, int reserve_nodes) : m(m), L(1, 0), R(1, 0), best(1, 0), sum(1, 0) {
        L.reserve(reserve_nodes + 1);
        R.reserve(reserve_nodes + 1);
        best.reserve(reserve_nodes + 1);
        sum.reserve(reserve_nodes + 1);
    }

    int insert(int v, int tl, int tr, int x) {  // one more vertex of colour x
        if (v == 0) {
            L.push_back(0), R.push_back(0), best.push_back(0), sum.push_back(0);
            v = (int)L.size() - 1;
        }
        if (tl == tr) {
            best[v] += 1;
            sum[v] = tl;
            return v;
        }
        int tm = (tl + tr) / 2;
        if (x <= tm) {
            int c = insert(L[v], tl, tm, x);
            L[v] = c;
        } else {
            int c = insert(R[v], tm + 1, tr, x);
            R[v] = c;
        }
        pull(v);
        return v;
    }

    void pull(int v) {
        int a = L[v], b = R[v];
        if (best[a] > best[b]) best[v] = best[a], sum[v] = sum[a];
        else if (best[a] < best[b]) best[v] = best[b], sum[v] = sum[b];
        else best[v] = best[a], sum[v] = sum[a] + sum[b];  // a tie: both halves dominate
    }

    int merge(int a, int b, int tl, int tr) {
        if (a == 0 || b == 0) return a ^ b;
        if (tl == tr) {
            best[a] += best[b];  // same colour on both sides: add the counts
            return a;
        }
        int tm = (tl + tr) / 2;
        L[a] = merge(L[a], L[b], tl, tm);
        R[a] = merge(R[a], R[b], tm + 1, tr);
        pull(a);
        return a;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> colour(n + 1);
    for (int v = 1; v <= n; ++v) cin >> colour[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int x, y;
        cin >> x >> y;
        adj[x].push_back(y);
        adj[y].push_back(x);
    }
    // Iterative DFS order from the root (a path of 1e5 vertices would overflow a recursive DFS's stack on some judges).
    vector<int> order, parent(n + 1, 0), st = {1};
    parent[1] = -1;
    while (!st.empty()) {
        int v = st.back();
        st.pop_back();
        order.push_back(v);
        for (int u : adj[v])
            if (u != parent[v]) parent[u] = v, st.push_back(u);
    }
    int h = 0;
    while ((1 << h) < n) ++h;
    ColourForest f(n, n * (h + 1));  // each vertex inserts one path of at most h + 1 nodes; merges create none
    vector<int> root(n + 1, 0);
    vector<long long> answer(n + 1);
    for (int i = n - 1; i >= 0; --i) {  // reverse DFS order: every child before its parent
        int v = order[i];
        root[v] = f.insert(root[v], 1, n, colour[v]);
        answer[v] = f.sum[root[v]];
        if (parent[v] > 0) root[parent[v]] = f.merge(root[parent[v]], root[v], 1, n);
    }
    for (int v = 1; v <= n; ++v) cout << answer[v] << (v < n ? ' ' : '\n');
    return 0;
}
