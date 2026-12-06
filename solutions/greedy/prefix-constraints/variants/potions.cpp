// Problem: Potions (Hard Version)  (variant: largest potions first, checked with a segment tree)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1526/C2
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/greedy/prefix-constraints/potions/
// Idea: try the potions from the largest value to the smallest (ties by position) and drink one whenever that keeps
// every prefix health >= 0. pre[j] = health after potion j with the potions accepted so far; drinking potion i adds
// a_i to pre[i..n], so it is allowed iff min(pre[i..n]) + a_i >= 0. A segment tree with range add and range min
// answers that check and applies the update. Why it works: non-negative potions come first and are always accepted
// (they never hurt). With them fixed, the negative potions must satisfy "for every prefix, total harm <= health from
// the non-negative ones", a condition that only gets easier when a potion is removed; for such a condition, taking the
// least harmful potions first is optimal (exchange: the first potion where an optimal set differs can replace the
// next-positioned potion of that set that the greedy has not yet decided).
// Complexity: O(n log n) time, O(n) memory. Health up to 2e14: long long.

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct SegTree {  // range add, range min over positions 1..n, all zero at the start
    int n;
    vector<long long> mn, lz;
    explicit SegTree(int n) : n(n), mn(4 * n, 0), lz(4 * n, 0) {}
    void add(int node, int l, int r, int ql, int qr, long long v) {
        if (qr < l || r < ql) return;
        if (ql <= l && r <= qr) {
            mn[node] += v, lz[node] += v;
            return;
        }
        int m = (l + r) / 2;
        add(2 * node, l, m, ql, qr, v);
        add(2 * node + 1, m + 1, r, ql, qr, v);
        mn[node] = min(mn[2 * node], mn[2 * node + 1]) + lz[node];
    }
    long long query(int node, int l, int r, int ql, int qr) const {
        if (qr < l || r < ql) return (long long)4e18;
        if (ql <= l && r <= qr) return mn[node];
        int m = (l + r) / 2;
        return min(query(2 * node, l, m, ql, qr), query(2 * node + 1, m + 1, r, ql, qr)) + lz[node];
    }
    void add(int l, int r, long long v) { add(1, 1, n, l, r, v); }
    long long query(int l, int r) const { return query(1, 1, n, l, r); }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    vector<int> order(n);
    iota(order.begin(), order.end(), 1);
    stable_sort(order.begin(), order.end(), [&](int x, int y) { return a[x] > a[y]; });
    SegTree st(n);
    int drunk = 0;
    for (int i : order) {
        if (st.query(i, n) + a[i] >= 0) {  // every prefix from i on stays non-negative
            st.add(i, n, a[i]);
            ++drunk;
        }
    }
    cout << drunk << '\n';
    return 0;
}
