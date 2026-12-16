// Problem: 1213G - Path Queries
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1213/G
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/kruskal-reconstruction-tree/cf1213g/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/kruskal-reconstruction-tree/
// Input: a tree with n vertices (1 <= n <= 2 * 10^5) and weights 1 <= w <= 2 * 10^5, then m queries q_i.
// Output: for each q_i the number of pairs u < v whose path has largest edge <= q_i.
// Idea: build the Kruskal reconstruction tree. Node k (value w) is the LCA of exactly
// leaves[left] * leaves[right] pairs, and every one of them has bottleneck w. So cntw[w] += that product,
// and the answer to q is the prefix sum of cntw up to q.
// Convention: vertices 1..n are the leaves, internal nodes n+1..cnt, node 0 = none; weights index cntw[1..W].
// Complexity: O(n log n) for the sort, O(n alpha(n)) for the DSU, O(W + m) for the prefix sums.

#include <algorithm>
#include <array>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<array<int, 3>> edges(n - 1);  // (w, u, v)
    for (auto& e : edges) cin >> e[1] >> e[2] >> e[0];
    sort(edges.begin(), edges.end());

    const int W = 200000;
    int total = 2 * n;  // leaves 1..n, internal nodes n+1..2n-1, index 0 unused
    vector<int> dsu(total), leaves(total, 0);
    iota(dsu.begin(), dsu.end(), 0);
    for (int v = 1; v <= n; ++v) leaves[v] = 1;
    auto find = [&](int x) {
        int r = x;
        while (dsu[r] != r) r = dsu[r];
        while (dsu[x] != r) {
            int nxt = dsu[x];
            dsu[x] = r;
            x = nxt;
        }
        return r;
    };

    vector<long long> cntw(W + 1, 0);  // cntw[w] = pairs whose bottleneck is exactly w
    int cnt = n;
    for (auto [w, u, v] : edges) {
        int a = find(u), b = find(v);
        if (a == b) continue;  // never happens in a tree, kept for safety
        int k = ++cnt;         // the new node: value w, children a and b
        leaves[k] = leaves[a] + leaves[b];
        cntw[w] += (long long)leaves[a] * leaves[b];  // pairs whose LCA is k
        dsu[a] = dsu[b] = k;
    }
    for (int w = 1; w <= W; ++w) cntw[w] += cntw[w - 1];  // now: pairs with bottleneck <= w

    string out;
    for (int i = 0; i < m; ++i) {
        int q;
        cin >> q;
        out += to_string(cntw[q]);
        out += i + 1 < m ? ' ' : '\n';
    }
    cout << out;
    return 0;
}
