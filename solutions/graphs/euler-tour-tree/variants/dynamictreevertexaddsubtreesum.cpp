// Problem: Dynamic Tree Vertex Add Subtree Sum (variant: link-cut tree with virtual children)
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/dynamic_tree_vertex_add_subtree_sum
// Topic: link-cut tree, subtree aggregates (https://mtuann.github.io/competitive-programming-cpp/topics/graphs/link-cut-tree/#subtree-aggregates-with-virtual-children)
// Idea: templates/graphs/link-cut-tree-subtree-sum.cpp unchanged. Every node keeps virt = the sum of the trees
// hanging from it by path-parent pointers; access moves sums between real and virtual children. "2 v p" =
// make_root(p), access(v): nothing below v is on its preferred path, so the answer is val[v] + virt[v].
// The input is 0-based: every vertex is shifted by one when it is read (node 0 is the empty node).
// Sums reach 4*10^14: long long.

#include <algorithm>
#include <array>
#include <cstdio>
#include <vector>

using namespace std;

struct LinkCutSubtree {
    vector<array<int, 2>> ch;
    vector<int> par;
    vector<char> rev;
    vector<long long> val;
    vector<long long> virt;  // sum over the trees hanging from x by path-parent pointers (its virtual children)
    vector<long long> sum;   // splay subtree + everything hanging from it: val + virt over the splay subtree

    explicit LinkCutSubtree(int n)
        : ch(n + 1, {0, 0}), par(n + 1, 0), rev(n + 1, 0), val(n + 1, 0), virt(n + 1, 0), sum(n + 1, 0) {}

    bool is_root(int x) const { return ch[par[x]][0] != x && ch[par[x]][1] != x; }
    void pull(int x) { sum[x] = sum[ch[x][0]] + sum[ch[x][1]] + val[x] + virt[x]; }
    void flip(int x) {
        if (!x) return;
        swap(ch[x][0], ch[x][1]);
        rev[x] ^= 1;
    }
    void push(int x) {
        if (rev[x]) flip(ch[x][0]), flip(ch[x][1]), rev[x] = 0;
    }
    void rotate(int x) {
        int p = par[x], g = par[p], d = ch[p][1] == x, b = ch[x][d ^ 1];
        if (!is_root(p)) ch[g][ch[g][1] == p] = x;
        par[x] = g;
        ch[x][d ^ 1] = p, par[p] = x;
        ch[p][d] = b;
        if (b) par[b] = p;
        pull(p), pull(x);
    }
    vector<int> stk;
    void splay(int x) {
        stk.assign(1, x);
        for (int y = x; !is_root(y); y = par[y]) stk.push_back(par[y]);
        while (!stk.empty()) push(stk.back()), stk.pop_back();
        while (!is_root(x)) {
            int p = par[x], g = par[p];
            if (!is_root(p)) rotate((ch[g][1] == p) == (ch[p][1] == x) ? p : x);
            rotate(x);
        }
    }
    int access(int x) {
        int last = 0;
        for (int y = x; y; last = y, y = par[y]) {
            splay(y);
            virt[y] += sum[ch[y][1]] - sum[last];  // the old lower part becomes virtual, last stops being virtual
            ch[y][1] = last;
            pull(y);
        }
        splay(x);
        return last;
    }
    void make_root(int x) { access(x), flip(x); }
    int find_root(int x) {
        access(x);
        for (; ch[x][0]; x = ch[x][0]) push(x);
        splay(x);
        return x;
    }
    bool connected(int u, int v) { return find_root(u) == find_root(v); }
    bool link(int u, int v) {
        make_root(u);
        if (find_root(v) == u) return false;
        access(v);  // v at the top of the root splay tree: no ancestor of v needs a new sum
        par[u] = v;
        virt[v] += sum[u];
        pull(v);
        return true;
    }
    bool cut(int u, int v) {
        make_root(u), access(v);
        if (ch[v][0] != u || ch[u][1]) return false;
        ch[v][0] = par[u] = 0;  // u was a real child: no virtual sum changes
        pull(v);
        return true;
    }
    void add(int u, long long x) { access(u), val[u] += x, pull(u); }
    long long subtree_sum(int v, int p) {
        make_root(p), access(v);
        return val[v] + virt[v];  // after access(v) nothing below v is on its path: all of it is virtual
    }
    long long component_sum(int u) {
        access(u);  // u at the top of the root splay tree: its sum covers the whole tree
        return sum[u];
    }
};

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    LinkCutSubtree t(n);
    for (int i = 1; i <= n; ++i) {
        long long a;
        scanf("%lld", &a);
        t.add(i, a);
    }
    for (int i = 0; i + 1 < n; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        t.link(u + 1, v + 1);  // the one conversion: input vertex u is node u + 1
    }
    while (q--) {
        int type;
        scanf("%d", &type);
        if (type == 0) {
            int u, v, w, x;
            scanf("%d %d %d %d", &u, &v, &w, &x);
            t.cut(u + 1, v + 1);
            t.link(w + 1, x + 1);
        } else if (type == 1) {
            int p;
            long long x;
            scanf("%d %lld", &p, &x);
            t.add(p + 1, x);
        } else {
            int v, p;
            scanf("%d %d", &v, &p);
            printf("%lld\n", t.subtree_sum(v + 1, p + 1));
        }
    }
    return 0;
}
