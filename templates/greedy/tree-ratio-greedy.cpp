// Template: ratio greedy on a rooted tree (order the vertices parent-first, minimize a pairwise cost).
// Signal: "a vertex can be processed only after its parent", every vertex has two weights, and the cost of
//   an order is sum over pairs (u before v) of d[u] * c[v]: weighted completion time with precedences,
//   "minimum inversions of a 0/1 tree", "color a tree" (POJ 2054), "monster hunter" style exchanges.
// Assumes: vertices 0..n-1, par[root] = -1 and par[v] is v's parent for every other v; c, d >= 0;
//   sum(c) * sum(d) fits long long (the cost never exceeds it).
// Exposes:
//   tree_ratio_order(par, c, d, root) -> {cost, order}: an order with every parent before its children that
//     minimizes cost = sum_i c[order[i]] * (d[order[0]] + ... + d[order[i-1]]).
// Why it is safe (exchange argument): two adjacent blocks A, B cost c_B * d_A in the order A B and c_A * d_B
//   in the order B A, so A goes first iff c_A * d_B >= c_B * d_A (larger ratio c / d first). The non-root
//   block with the largest ratio is placed right after its parent's block in some optimal order, so the two
//   blocks merge into one block (sums of c and of d) and the argument repeats on a smaller tree.
// Complexity: O(n log n) time (a heap with lazy deletion, a DSU for "the block that holds my parent"),
//   O(n) memory.
// Main trap: picking the best vertex among those whose parent is already placed (a priority-queue
//   topological sort) is wrong; the cross-multiplied ratios need 128 bits when c and d sums are near 1e18.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/scheduling-exchange-arguments/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/greedy/scheduling-exchange-arguments/rootedtreetopologicalorderwithminimuminversions/

#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct TreeRatioResult {
    long long cost;
    vector<int> order;
};

TreeRatioResult tree_ratio_order(const vector<int> &par, vector<long long> c, vector<long long> d, int root) {
    int n = par.size();
    struct Item {
        long long c, d;
        int v, ver;
    };
    // a "less than" b: a has the smaller ratio c / d, so b leaves the max-heap first. A block with
    // c = d = 0 costs nothing wherever it goes, so it is put first (largest) to keep the order strict.
    auto smaller = [](const Item &a, const Item &b) {
        bool za = a.c == 0 && a.d == 0, zb = b.c == 0 && b.d == 0;
        if (za || zb) return !za && zb;
        return (__int128)a.c * b.d < (__int128)b.c * a.d;
    };
    priority_queue<Item, vector<Item>, decltype(smaller)> pq(smaller);
    vector<int> up(n), ver(n, 0), nxt(n, -1), tail(n);
    for (int v = 0; v < n; ++v) {
        up[v] = v, tail[v] = v;
        if (v != root) pq.push({c[v], d[v], v, 0});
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
    long long cost = 0;
    while (!pq.empty()) {
        Item it = pq.top();
        pq.pop();
        int v = it.v;
        if (up[v] != v || ver[v] != it.ver) continue;  // stale: merged away or changed since pushed
        int p = find(par[v]);                          // the block that holds v's parent
        cost += c[v] * d[p];                           // every vertex of block v comes after all of block p
        c[p] += c[v], d[p] += d[v];
        nxt[tail[p]] = v, tail[p] = tail[v];           // block p, then block v
        up[v] = p, ++ver[p];
        if (p != root) pq.push({c[p], d[p], p, ver[p]});
    }
    vector<int> order;
    for (int v = root; v != -1; v = nxt[v]) order.push_back(v);
    return {cost, order};
}

int main() {
    // The worked example of the page: root 0 with children 1 and 2, vertex 3 below 1.
    vector<int> par = {-1, 0, 0, 1};
    vector<long long> c = {0, 1, 2, 6}, d = {1, 4, 2, 1};
    TreeRatioResult r = tree_ratio_order(par, c, d, 0);
    cout << r.cost << '\n';  // 43
    for (int v : r.order) cout << v << ' ';
    cout << '\n';  // 0 1 3 2
    return 0;
}
