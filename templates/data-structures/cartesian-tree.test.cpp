// Stress test: CartesianTree (stack build) vs the recursive definition (the leftmost minimum of a range is
// its root, the two sides are its subtrees), plus the facts the topic page proves: heap order, in-order =
// 1..n, the subtree range [lo, hi], and lca(l, r) = the leftmost position of min(a[l..r]).
#define main template_demo_main
#include "cartesian-tree.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>

// Reference: build [l, r] recursively, root = leftmost minimum. O(n^2).
static void brute(const vector<int>& a, int l, int r, int p, vector<int>& par, vector<int>& lo, vector<int>& hi, int& root) {
    if (l > r) return;
    int m = l;
    for (int i = l + 1; i <= r; ++i)
        if (a[i] < a[m]) m = i;
    par[m] = p;
    lo[m] = l;
    hi[m] = r;
    if (p == 0) root = m;
    brute(a, l, m - 1, m, par, lo, hi, root);
    brute(a, m + 1, r, m, par, lo, hi, root);
}

static void check(const vector<int>& a) {
    int n = static_cast<int>(a.size()) - 1;
    CartesianTree ct(a);
    vector<int> par(n + 1, 0), lo(n + 1, 0), hi(n + 1, 0);
    int root = 0;
    brute(a, 1, n, 0, par, lo, hi, root);
    assert(ct.n == n && ct.root == root);
    for (int v = 1; v <= n; ++v) {
        assert(ct.par[v] == par[v] && ct.lo[v] == lo[v] && ct.hi[v] == hi[v]);
        if (ct.lc[v]) assert(ct.par[ct.lc[v]] == v && ct.lc[v] < v);
        if (ct.rc[v]) assert(ct.par[ct.rc[v]] == v && ct.rc[v] > v);
        if (ct.par[v]) assert(a[ct.par[v]] <= a[v]);  // heap order
    }
    // in-order traversal is 1..n
    vector<int> order;
    function<void(int)> dfs = [&](int v) {
        if (!v) return;
        dfs(ct.lc[v]);
        order.push_back(v);
        dfs(ct.rc[v]);
    };
    dfs(ct.root);
    assert(static_cast<int>(order.size()) == n);
    for (int i = 0; i < n; ++i) assert(order[i] == i + 1);
    // lca(l, r) by walking up = leftmost argmin of a[l..r]
    vector<int> depth(n + 1, 0);
    function<void(int, int)> setd = [&](int v, int d) {
        if (!v) return;
        depth[v] = d;
        setd(ct.lc[v], d + 1);
        setd(ct.rc[v], d + 1);
    };
    setd(ct.root, 0);
    for (int l = 1; l <= n; ++l) {
        int m = l;
        for (int r = l; r <= n; ++r) {
            if (a[r] < a[m]) m = r;
            int x = l, y = r;
            while (depth[x] > depth[y]) x = ct.par[x];
            while (depth[y] > depth[x]) y = ct.par[y];
            while (x != y) x = ct.par[x], y = ct.par[y];
            assert(x == m);
        }
    }
}

int main() {
    // Edge cases: n = 0, n = 1, two values both ways, all equal, sorted, reverse sorted.
    {
        CartesianTree empty(vector<int>{0});
        assert(empty.n == 0 && empty.root == 0);
        check({0, 7});
        check({0, 4, 2});
        check({0, 2, 4});
        check({0, 3, 3, 3, 3});
        check({0, 1, 2, 3, 4, 5, 6});
        check({0, 6, 5, 4, 3, 2, 1});
    }
    // The worked example on the topic page.
    {
        vector<int> a = {0, 5, 2, 7, 1, 3, 6, 4};
        CartesianTree ct(a);
        assert(ct.root == 4);
        assert((ct.par == vector<int>{0, 2, 4, 2, 0, 4, 7, 5}));
        assert((ct.lo == vector<int>{0, 1, 1, 3, 1, 5, 6, 6}));
        assert((ct.hi == vector<int>{0, 1, 3, 3, 7, 7, 6, 7}));
        check(a);
    }
    mt19937 rng(20261204);
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 30;
        int span = (round % 3 == 0) ? 3 : 1000000000;  // many ties, or almost distinct
        vector<int> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = static_cast<int>(rng() % span) - span / 2;
        check(a);
    }
    return 0;
}
