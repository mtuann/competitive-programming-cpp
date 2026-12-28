// Template: lazy segment tree (range affine x -> b*x + c, which covers range assign and range add; range sum)
// Signal: "set every element of [l, r] to x", "add x" and "multiply by x" mixed with range sums, online; or any update
//          x -> b*x + c, usually modulo a prime.
// Assumes: 1-based a[1..n] (a[0] unused); node 1 is the root over [1, n], node v has children 2v and 2v + 1;
//          inclusive ranges [l, r] with 1 <= l <= r <= n.
//          MOD = 0: exact long long, every sum and every product of pending b values must fit (b = 0 or 1 only: no product grows).
//          MOD > 0: everything modulo MOD, with a[i], b, c in [0, MOD) and MOD <= 2*10^9.
// Exposes: LazyAffineSegTree<MOD>(n), build(a) with a.size() = n + 1, range_affine(l, r, b, c), range_sum(l, r).
//          Assign x = range_affine(l, r, 0, x); add x = range_affine(l, r, 1, x); multiply by x = range_affine(l, r, x, 0).
// Complexity: O(n) build, O(log n) range affine and range sum, 12n numbers of memory (t, lazy_b, lazy_c, 4n each).
// Main trap: "no tag" is (1, 0), not c == 0: a push that tests only c loses "assign 0" = (0, 0) and "multiply" = (b, 0).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/lazy-segment-tree/

#include <iostream>
#include <vector>

using namespace std;

template <long long MOD>
struct LazyAffineSegTree {
    int n;
    vector<long long> t;               // t[v] = true sum of the range of node v
    vector<long long> lazy_b, lazy_c;  // the children of v still owe x -> lazy_b[v] * x + lazy_c[v]; (1, 0) = nothing

    explicit LazyAffineSegTree(int n) : n(n), t(4 * n, 0), lazy_b(4 * n, 1), lazy_c(4 * n, 0) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void range_affine(int l, int r, long long b, long long c) { range_affine(1, 1, n, l, r, b, c); }
    long long range_sum(int l, int r) { return range_sum(1, 1, n, l, r); }

private:
    static long long reduce(long long x) {
        if constexpr (MOD > 0) return x % MOD;
        return x;
    }

    void build(int v, int tl, int tr, const vector<long long> &a) {
        lazy_b[v] = 1, lazy_c[v] = 0;
        if (tl == tr) {
            t[v] = a[tl];
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        t[v] = reduce(t[2 * v] + t[2 * v + 1]);
    }

    void apply(int v, int tl, int tr, long long b, long long c) {
        t[v] = reduce(b * t[v] + c * (tr - tl + 1));
        lazy_c[v] = reduce(b * lazy_c[v] + c);  // old tag first, new one second: b * (b1 * x + c1) + c
        lazy_b[v] = reduce(b * lazy_b[v]);
    }

    void push(int v, int tl, int tr) {
        if (lazy_b[v] == 1 && lazy_c[v] == 0) {
            return;
        }
        int tm = (tl + tr) / 2;
        apply(2 * v, tl, tm, lazy_b[v], lazy_c[v]);
        apply(2 * v + 1, tm + 1, tr, lazy_b[v], lazy_c[v]);
        lazy_b[v] = 1, lazy_c[v] = 0;
    }

    void range_affine(int v, int tl, int tr, int l, int r, long long b, long long c) {
        if (r < tl || tr < l) {
            return;
        }
        if (l <= tl && tr <= r) {
            apply(v, tl, tr, b, c);
            return;
        }
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        range_affine(2 * v, tl, tm, l, r, b, c);
        range_affine(2 * v + 1, tm + 1, tr, l, r, b, c);
        t[v] = reduce(t[2 * v] + t[2 * v + 1]);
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
        return reduce(range_sum(2 * v, tl, tm, l, r) + range_sum(2 * v + 1, tm + 1, tr, l, r));
    }
};

int main() {
    LazyAffineSegTree<0> st(5);
    st.build({0, 1, 2, 3, 4, 5});  // a[1..5]
    st.range_affine(2, 4, 0, 7);   // assign 7: 1 7 7 7 5
    st.range_affine(3, 5, 1, 2);   // add 2:    1 7 9 9 7
    cout << st.range_sum(1, 5) << '\n';  // 33
    st.range_affine(1, 5, 0, 0);   // assign 0
    cout << st.range_sum(2, 4) << '\n';  // 0

    LazyAffineSegTree<998244353> md(2);
    md.build({0, 10, 20});
    md.range_affine(1, 2, 3, 4);         // 34 64
    cout << md.range_sum(1, 2) << '\n';  // 98
    return 0;
}
