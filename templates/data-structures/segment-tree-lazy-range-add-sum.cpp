// Template: lazy segment tree (range add, range sum)
// Signal: online range additions interleaved with range-sum queries on one array.
// Assumes: 1-based a[1..n] (a[0] unused); node 1 is the root over [1, n], node v has children 2v and 2v + 1;
//          inclusive ranges [l, r] with 1 <= l <= r <= n; updates are additive only; sums fit in long long.
// Exposes: LazySegTree(n), build(a) with a.size() = n + 1, range_add(l, r, x) adds x to a[l..r], range_sum(l, r).
// Complexity: O(n) build, O(log n) range add and range sum, 8n numbers of memory (t and lazy, 4n each).
// Main trap: a fully covered node is already correct while its children still owe lazy[v]; push before looking inside.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/lazy-segment-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/lazy-segment-tree/horriblequeries/

#include <iostream>
#include <vector>

using namespace std;

struct LazySegTree {
    int n;
    vector<long long> t;     // t[v] = true sum of the range of node v
    vector<long long> lazy;  // lazy[v] = amount every element of the range still owes to the children of v

    explicit LazySegTree(int n) : n(n), t(4 * n, 0), lazy(4 * n, 0) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void range_add(int l, int r, long long x) { range_add(1, 1, n, l, r, x); }
    long long range_sum(int l, int r) { return range_sum(1, 1, n, l, r); }

private:
    void build(int v, int tl, int tr, const vector<long long> &a) {
        lazy[v] = 0;
        if (tl == tr) {
            t[v] = a[tl];
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        t[v] = t[2 * v] + t[2 * v + 1];
    }

    void apply(int v, int tl, int tr, long long x) {
        t[v] += x * (tr - tl + 1);
        lazy[v] += x;
    }

    void push(int v, int tl, int tr) {
        if (lazy[v] == 0) {
            return;
        }
        int tm = (tl + tr) / 2;
        apply(2 * v, tl, tm, lazy[v]);
        apply(2 * v + 1, tm + 1, tr, lazy[v]);
        lazy[v] = 0;
    }

    void range_add(int v, int tl, int tr, int l, int r, long long x) {
        if (r < tl || tr < l) {
            return;
        }
        if (l <= tl && tr <= r) {
            apply(v, tl, tr, x);
            return;
        }
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        range_add(2 * v, tl, tm, l, r, x);
        range_add(2 * v + 1, tm + 1, tr, l, r, x);
        t[v] = t[2 * v] + t[2 * v + 1];
    }

    long long range_sum(int v, int tl, int tr, int l, int r) {
        if (r < tl || tr < l) {
            return 0;
        }
        if (l <= tl && tr <= r) {
            return t[v];
        }
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        return range_sum(2 * v, tl, tm, l, r) + range_sum(2 * v + 1, tm + 1, tr, l, r);
    }
};

int main() {
    vector<long long> a = {0, 1, 2, 3, 4, 5};  // a[1..5]
    LazySegTree st(5);
    st.build(a);
    st.range_add(2, 4, 10);
    cout << st.range_sum(1, 5) << '\n';  // 15 + 30 = 45
    cout << st.range_sum(3, 5) << '\n';  // 13 + 14 + 5 = 32
    return 0;
}
