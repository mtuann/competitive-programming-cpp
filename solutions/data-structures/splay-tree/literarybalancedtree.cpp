// Problem: 文艺平衡树 (Literary Balanced Tree)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P3391
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/splay-tree/literarybalancedtree/
// Approach: the sequence 1..n in a splay tree over positions (templates/data-structures/splay-tree-sequence.cpp);
//           each reversal splays the nodes just outside [l, r] so that [l, r] is one subtree, and flips its tag.
//           O((n + m) log n) amortized.

#include <array>
#include <cstdio>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct SplaySequence {
    vector<array<int, 2>> ch;
    vector<int> par, sz, val;
    vector<char> rev;  // rev[v]: the children of v (and everything below) must still be swapped
    int root = 0;

    explicit SplaySequence(const vector<int> &a) {
        int n = (int)a.size();
        ch.assign(n + 3, {0, 0}), par.assign(n + 3, 0), sz.assign(n + 3, 0), val.assign(n + 3, 0), rev.assign(n + 3, 0);
        // node i + 1 holds in-order position i + 1 (0-based i over [sentinel, a..., sentinel])
        for (int i = 0; i < n; ++i) val[i + 2] = a[i];
        root = build(1, n + 2, 0);
    }

    int build(int l, int r, int p) {  // balanced tree over nodes l..r (node id = in-order position)
        if (l > r) return 0;
        int m = (l + r) / 2;
        par[m] = p;
        ch[m][0] = build(l, m - 1, m);
        ch[m][1] = build(m + 1, r, m);
        pull(m);
        return m;
    }

    void pull(int v) { sz[v] = 1 + sz[ch[v][0]] + sz[ch[v][1]]; }

    void push(int v) {
        if (rev[v]) {
            swap(ch[v][0], ch[v][1]);
            if (ch[v][0]) rev[ch[v][0]] ^= 1;
            if (ch[v][1]) rev[ch[v][1]] ^= 1;
            rev[v] = 0;
        }
    }

    int side(int x) { return ch[par[x]][1] == x; }

    void rotate(int x) {  // x moves above its parent p; the in-order does not change
        int p = par[x], g = par[p], d = side(x), b = ch[x][d ^ 1];
        if (g) ch[g][side(p)] = x;
        par[x] = g;
        ch[x][d ^ 1] = p, par[p] = x;
        ch[p][d] = b;
        if (b) par[b] = p;
        pull(p), pull(x);
    }

    // Rotates x up until its parent is goal. Every ancestor of x must already be pushed (kth does it).
    void splay(int x, int goal) {
        while (par[x] != goal) {
            int p = par[x], g = par[p];
            if (g != goal) rotate(side(x) == side(p) ? p : x);  // zig-zig: parent first; zig-zag: x twice
            rotate(x);
        }
        if (!goal) root = x;
    }

    int kth(int k) {  // the k-th node in in-order (sentinels included), pushing tags on the way down
        int v = root;
        while (true) {
            push(v);
            int ls = sz[ch[v][0]];
            if (k <= ls) v = ch[v][0];
            else if (k == ls + 1) return v;
            else k -= ls + 1, v = ch[v][1];
        }
    }

    // The subtree that holds exactly positions l..r (1-based, without sentinels).
    int range(int l, int r) {
        int x = kth(l), y = kth(r + 2);  // the nodes just before l and just after r
        splay(x, 0);
        splay(y, x);
        return ch[y][0];
    }

    void reverse(int l, int r) { rev[range(l, r)] ^= 1; }

    int get(int i) {
        int x = kth(i + 1);
        splay(x, 0);
        return val[x];
    }

    vector<int> to_vector() {  // in-order without the sentinels, iterative
        vector<int> out;
        vector<int> st;
        int v = root;
        while (v || !st.empty()) {
            while (v) push(v), st.push_back(v), v = ch[v][0];
            v = st.back(), st.pop_back();
            out.push_back(val[v]);
            v = ch[v][1];
        }
        return vector<int>(out.begin() + 1, out.end() - 1);
    }
};

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) a[i] = i + 1;
    SplaySequence s(a);
    for (int i = 0; i < m; ++i) {
        int l, r;
        if (scanf("%d %d", &l, &r) != 2) return 0;
        s.reverse(l, r);
    }
    vector<int> out = s.to_vector();
    for (int i = 0; i < n; ++i) printf("%d%c", out[i], i + 1 < n ? ' ' : '\n');
    return 0;
}
