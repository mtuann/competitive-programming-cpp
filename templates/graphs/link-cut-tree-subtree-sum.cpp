// Template: Link-cut tree with subtree sums (virtual children)
// Signal: a forest changes online by link and cut, and queries ask for the sum over a subtree ("the subtree of v
//   when p is its parent", the side of an edge, the whole component).
// Assumes: vertices 1..n (node 0 is the empty node), values on vertices, long long sums; values are added
//   (a commutative, invertible aggregate: the virtual sums are updated by subtraction). link / cut check their
//   precondition and return false otherwise.
// Exposes: LinkCutSubtree(n), add(u, x), subtree_sum(v, p) (the subtree of v in the tree rooted at p; for an
//   edge (v, p) it is v's side of the edge), component_sum(u), connected, link, cut, make_root.
//   (A path sum needs a second aggregate without virt: keep both fields, see the topic page.)
// Complexity: O(log n) amortized per operation; 37 bytes per node.
// Main trap: every place that changes which child is "real" (access) or adds a whole tree below a node (link)
//   must update virt[], and link must first make v the top of the root splay tree (access + splay), or the
//   sums of v's ancestors stay stale.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/link-cut-tree/#subtree-aggregates-with-virtual-children

#include <algorithm>
#include <array>
#include <iostream>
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
    // the tree 1 - 2, 2 - 3, 2 - 4 with values 1, 2, 3, 4
    LinkCutSubtree t(4);
    for (int v = 1; v <= 4; ++v) t.add(v, v);
    t.link(1, 2), t.link(3, 2), t.link(4, 2);
    cout << t.subtree_sum(2, 1) << ' ' << t.subtree_sum(1, 2) << '\n';  // 9 1
    t.cut(2, 4);
    cout << t.component_sum(4) << ' ' << t.component_sum(1) << '\n';    // 4 6
    return 0;
}
