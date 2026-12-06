// Problem: P3391 文艺平衡树 (Literary Balanced Tree)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P3391
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/splay-tree/literarybalancedtree/
// Idea (implicit treap instead of a splay tree): the sequence 1..n is an implicit treap; "l r" splits off the first
// l - 1 elements and then the next r - l + 1, flips the reverse tag of the middle part, and merges the three back.
// The final sequence is one in-order walk that pushes the tags. Positions are 1-based as in the input.
// Complexity: O((n + m) log n) expected time, O(n) memory.

#include <cstdio>
#include <random>
#include <utility>
#include <vector>

using namespace std;

struct ImplicitTreap {
    vector<int> L, R, sz, val;
    vector<unsigned> pri;
    vector<char> rev;
    mt19937 rng{20261205};

    explicit ImplicitTreap(int n) : L(n + 1), R(n + 1), sz(n + 1), val(n + 1), pri(n + 1), rev(n + 1, 0) {}

    int make(int id, int v) {  // node id holds value v
        L[id] = R[id] = 0, sz[id] = 1, val[id] = v, pri[id] = rng();
        return id;
    }
    void push(int t) {
        if (t && rev[t]) {
            swap(L[t], R[t]);
            if (L[t]) rev[L[t]] ^= 1;
            if (R[t]) rev[R[t]] ^= 1;
            rev[t] = 0;
        }
    }
    void pull(int t) { sz[t] = 1 + sz[L[t]] + sz[R[t]]; }

    int merge(int a, int b) {
        if (!a || !b) return a ? a : b;
        if (pri[a] > pri[b]) {
            push(a);
            R[a] = merge(R[a], b);
            pull(a);
            return a;
        }
        push(b);
        L[b] = merge(a, L[b]);
        pull(b);
        return b;
    }
    // (first k elements, the rest)
    pair<int, int> split(int t, int k) {
        if (!t) return {0, 0};
        push(t);
        if (sz[L[t]] >= k) {
            auto [a, b] = split(L[t], k);
            L[t] = b;
            pull(t);
            return {a, t};
        }
        auto [a, b] = split(R[t], k - sz[L[t]] - 1);
        R[t] = a;
        pull(t);
        return {t, b};
    }
};

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    ImplicitTreap tr(n);
    int root = 0;
    for (int i = 1; i <= n; ++i) root = tr.merge(root, tr.make(i, i));  // the sequence starts as 1..n
    while (m--) {
        int l, r;
        scanf("%d %d", &l, &r);
        auto [a, bc] = tr.split(root, l - 1);
        auto [b, c] = tr.split(bc, r - l + 1);
        tr.rev[b] ^= 1;  // b is exactly positions l..r
        root = tr.merge(tr.merge(a, b), c);
    }
    // iterative in-order walk, pushing tags on the way down
    vector<int> st, out;
    out.reserve(n);
    int t = root;
    while (t || !st.empty()) {
        while (t) tr.push(t), st.push_back(t), t = tr.L[t];
        t = st.back(), st.pop_back();
        out.push_back(tr.val[t]);
        t = tr.R[t];
    }
    for (int i = 0; i < n; ++i) printf("%d%c", out[i], i + 1 < n ? ' ' : '\n');
    return 0;
}
