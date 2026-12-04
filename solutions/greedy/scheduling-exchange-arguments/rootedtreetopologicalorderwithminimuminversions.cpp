// Library Checker - Rooted Tree Topological Order with Minimum Inversions
// https://judge.yosupo.jp/problem/rooted_tree_topological_order_with_minimum_inversions
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/scheduling-exchange-arguments/
// A rooted tree on vertices 0..N-1 (root 0, parent p_i < i), weights c_i, d_i >= 0 with sum c, sum d <= 1e9.
// Find a permutation with every ancestor before its descendants minimizing
// X = sum_i c[p_i] * (d[p_0] + ... + d[p_{i-1}]); print X and the permutation (any optimal one).
// Ratio greedy: the non-root block with the largest c / d goes right after the block of its parent, so merge
// it there (X += c_block * d_parent_block) and repeat; a heap with lazy deletion picks the block, a DSU
// finds the parent's block, linked lists keep each block's order. O(N log N); X <= 1e9 * 1e9 = 1e18.
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> par(n, -1);
    for (int i = 1; i < n; ++i) cin >> par[i];
    vector<long long> c(n), d(n);
    for (auto &x : c) cin >> x;
    for (auto &x : d) cin >> x;

    struct Item {
        long long c, d;
        int v, ver;
    };
    auto smaller = [](const Item &a, const Item &b) {  // a has the smaller ratio c / d
        bool za = a.c == 0 && a.d == 0, zb = b.c == 0 && b.d == 0;
        if (za || zb) return !za && zb;                 // c = d = 0 goes anywhere: put it first
        return a.c * b.d < b.c * a.d;                   // sums <= 1e9: the products fit long long
    };
    priority_queue<Item, vector<Item>, decltype(smaller)> pq(smaller);
    vector<int> up(n), ver(n, 0), nxt(n, -1), tail(n);
    for (int v = 0; v < n; ++v) {
        up[v] = v, tail[v] = v;
        if (v != 0) pq.push({c[v], d[v], v, 0});
    }
    auto find = [&](int v) {
        int r = v;
        while (up[r] != r) r = up[r];
        while (up[v] != r) {
            int w = up[v];
            up[v] = r, v = w;
        }
        return r;
    };
    long long x = 0;
    while (!pq.empty()) {
        Item it = pq.top();
        pq.pop();
        int v = it.v;
        if (up[v] != v || ver[v] != it.ver) continue;  // stale entry
        int p = find(par[v]);                          // block of v's parent
        x += c[v] * d[p];                              // block v runs after all of block p
        c[p] += c[v], d[p] += d[v];
        nxt[tail[p]] = v, tail[p] = tail[v];
        up[v] = p, ++ver[p];
        if (p != 0) pq.push({c[p], d[p], p, ver[p]});
    }
    cout << x << '\n';
    for (int v = 0; v != -1; v = nxt[v]) cout << v << (nxt[v] == -1 ? '\n' : ' ');
    return 0;
}
