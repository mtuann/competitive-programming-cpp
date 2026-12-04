// Problem: Dynamic Tree Vertex Add Path Sum
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/dynamic_tree_vertex_add_path_sum
// Topic: link-cut tree (https://mtuann.github.io/competitive-programming-cpp/topics/graphs/link-cut-tree/)
// Idea: templates/graphs/link-cut-tree.cpp unchanged. The input is 0-based: every vertex is shifted
// by one when it is read (node 0 is the template's empty node). "0 u v w x" = cut(u, v) then link(w, x);
// "1 p x" = add(p, x); "2 u v" = path_sum(u, v). Sums reach 4*10^14: long long.

#include <algorithm>
#include <array>
#include <cstdio>
#include <vector>

using namespace std;

struct LinkCut {
    vector<array<int, 2>> ch;  // children in the splay tree (0 = none); in-order = top to bottom of the path
    vector<int> par;           // splay parent, or path-parent if x is the top of its splay tree
    vector<char> rev;          // children already swapped, the children's subtrees still to be flipped
    vector<long long> val, sum;

    explicit LinkCut(int n) : ch(n + 1, {0, 0}), par(n + 1, 0), rev(n + 1, 0), val(n + 1, 0), sum(n + 1, 0) {}

    bool is_root(int x) const { return ch[par[x]][0] != x && ch[par[x]][1] != x; }
    void pull(int x) { sum[x] = sum[ch[x][0]] + val[x] + sum[ch[x][1]]; }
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
        if (!is_root(p)) ch[g][ch[g][1] == p] = x;  // p's parent keeps a child pointer only inside the splay tree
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
        while (!stk.empty()) push(stk.back()), stk.pop_back();  // top of the splay tree first
        while (!is_root(x)) {
            int p = par[x], g = par[p];
            if (!is_root(p)) rotate((ch[g][1] == p) == (ch[p][1] == x) ? p : x);
            rotate(x);
        }
    }
    // Makes the path root..x one splay tree with x at its top and nothing below x on it.
    int access(int x) {
        int last = 0;
        for (int y = x; y; last = y, y = par[y]) {
            splay(y);
            ch[y][1] = last;  // the old lower part becomes a path-parent child, the new one joins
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
        if (find_root(v) == u) return false;  // already in one tree (also u == v)
        splay(v);                             // v at the top of the root splay tree: the potential grows by log n only
        par[u] = v;
        return true;
    }
    bool cut(int u, int v) {
        make_root(u), access(v);
        if (ch[v][0] != u || ch[u][1]) return false;  // the path u..v must be exactly u, v
        ch[v][0] = par[u] = 0;
        pull(v);
        return true;
    }
    void set(int u, long long x) { access(u), val[u] = x, pull(u); }
    void add(int u, long long x) { access(u), val[u] += x, pull(u); }
    long long path_sum(int u, int v) {
        make_root(u), access(v);
        return sum[v];
    }
};

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    LinkCut lct(n);
    for (int i = 1; i <= n; ++i) {
        long long a;
        scanf("%lld", &a);
        lct.set(i, a);
    }
    for (int i = 0; i + 1 < n; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        lct.link(u + 1, v + 1);  // the one conversion: input vertex u is node u + 1
    }
    while (q--) {
        int type;
        scanf("%d", &type);
        if (type == 0) {
            int u, v, w, x;
            scanf("%d %d %d %d", &u, &v, &w, &x);
            lct.cut(u + 1, v + 1);
            lct.link(w + 1, x + 1);
        } else if (type == 1) {
            int p;
            long long x;
            scanf("%d %lld", &p, &x);
            lct.add(p + 1, x);
        } else {
            int u, v;
            scanf("%d %d", &u, &v);
            printf("%lld\n", lct.path_sum(u + 1, v + 1));
        }
    }
    return 0;
}
