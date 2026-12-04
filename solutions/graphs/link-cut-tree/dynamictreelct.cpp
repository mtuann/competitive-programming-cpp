// Problem: 【模板】动态树（LCT） (Dynamic Tree, link-cut tree template)
// Judge: Luogu P3690
// Source URL: https://www.luogu.com.cn/problem/P3690
// Topic: link-cut tree (https://mtuann.github.io/competitive-programming-cpp/topics/graphs/link-cut-tree/)
// Idea: templates/graphs/link-cut-tree.cpp with + replaced by xor. "0 x y": make_root(x), access(y),
// read the path xor at y. "1 x y": link only if not connected; "2 x y": cut only if the edge exists; the
// template's link / cut check exactly that and do nothing otherwise. "3 x y": set the value of x.
// Vertices are 1..n in the input: no conversion.

#include <array>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct LinkCut {
    vector<array<int, 2>> ch;
    vector<int> par;
    vector<char> rev;
    vector<int> val, agg;  // agg = xor of the splay subtree

    explicit LinkCut(int n) : ch(n + 1, {0, 0}), par(n + 1, 0), rev(n + 1, 0), val(n + 1, 0), agg(n + 1, 0) {}

    bool is_root(int x) const { return ch[par[x]][0] != x && ch[par[x]][1] != x; }
    void pull(int x) { agg[x] = agg[ch[x][0]] ^ val[x] ^ agg[ch[x][1]]; }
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
    void set(int u, int x) { access(u), val[u] = x, pull(u); }
    int path_xor(int u, int v) {
        make_root(u), access(v);
        return agg[v];
    }
};

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    LinkCut lct(n);
    for (int i = 1; i <= n; ++i) {
        int a;
        scanf("%d", &a);
        lct.set(i, a);
    }
    while (m--) {
        int op, x, y;
        scanf("%d %d %d", &op, &x, &y);
        if (op == 0) printf("%d\n", lct.path_xor(x, y));
        else if (op == 1) lct.link(x, y);
        else if (op == 2) lct.cut(x, y);
        else lct.set(x, y);
    }
    return 0;
}
