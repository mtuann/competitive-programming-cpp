// Problem: Dynamic Tree Vertex Set Path Composite
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/dynamic_tree_vertex_set_path_composite
// Topic: link-cut tree, non-commutative path aggregate
//   (https://mtuann.github.io/competitive-programming-cpp/topics/graphs/link-cut-tree/#non-commutative-path-aggregates)
// Idea: the template with the sum replaced by two compositions of linear functions: fwd = the splay subtree
// read top to bottom of the path, bwd = bottom to top. A flip swaps the children AND fwd with bwd. After
// make_root(u), access(v) the path u..v is v's splay tree in top-to-bottom order, so fwd[v] is
// f_{p_k}(...f_{p_1}(x)). Input vertices are 0-based: shifted by one when read.

#include <array>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

const long long MOD = 998244353;
struct F {  // x -> a x + b
    long long a = 1, b = 0;
};
F then(F f, F g) { return {g.a * f.a % MOD, (g.a * f.b + g.b) % MOD}; }  // first f, then g

struct LinkCut {
    vector<array<int, 2>> ch;
    vector<int> par;
    vector<char> rev;
    vector<F> val, fwd, bwd;

    explicit LinkCut(int n) : ch(n + 1, {0, 0}), par(n + 1, 0), rev(n + 1, 0), val(n + 1), fwd(n + 1), bwd(n + 1) {}

    bool is_root(int x) const { return ch[par[x]][0] != x && ch[par[x]][1] != x; }
    void pull(int x) {
        fwd[x] = then(then(fwd[ch[x][0]], val[x]), fwd[ch[x][1]]);
        bwd[x] = then(then(bwd[ch[x][1]], val[x]), bwd[ch[x][0]]);
    }
    void flip(int x) {
        if (!x) return;
        swap(ch[x][0], ch[x][1]);
        swap(fwd[x], bwd[x]);  // the reversed path is read in the other direction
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
    bool link(int u, int v) {
        make_root(u);
        if (find_root(v) == u) return false;
        splay(v);
        par[u] = v;
        return true;
    }
    bool cut(int u, int v) {
        make_root(u), access(v);
        if (ch[v][0] != u || ch[u][1]) return false;
        ch[v][0] = par[u] = 0;
        pull(v);
        return true;
    }
    void set(int u, F f) { access(u), val[u] = f, pull(u); }
    F path(int u, int v) {
        make_root(u), access(v);
        return fwd[v];
    }
};

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    LinkCut lct(n);
    for (int i = 1; i <= n; ++i) {
        F f;
        scanf("%lld %lld", &f.a, &f.b);
        lct.set(i, f);
    }
    for (int i = 0; i + 1 < n; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        lct.link(u + 1, v + 1);
    }
    while (q--) {
        int t;
        scanf("%d", &t);
        if (t == 0) {
            int u, v, w, x;
            scanf("%d %d %d %d", &u, &v, &w, &x);
            lct.cut(u + 1, v + 1);
            lct.link(w + 1, x + 1);
        } else if (t == 1) {
            int p;
            F f;
            scanf("%d %lld %lld", &p, &f.a, &f.b);
            lct.set(p + 1, f);
        } else {
            int u, v;
            long long x;
            scanf("%d %d %lld", &u, &v, &x);
            F f = lct.path(u + 1, v + 1);
            printf("%lld\n", (f.a * x + f.b) % MOD);
        }
    }
    return 0;
}
