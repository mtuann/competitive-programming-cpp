// Template: Link-cut tree (point add, path sum, link, cut, connected)
// Signal: a forest changes online by link and cut, and queries ask about one path (sum, connectivity, root).
// Assumes: vertices 1..n (node 0 is the empty node), values on vertices, long long sums.
//   link(u, v) and cut(u, v) check their precondition and return false (changing nothing) when it fails;
//   path_sum(u, v) needs u and v in the same tree. Before the first operation you may build a static tree in
//   O(n) by setting par[v] = parent of v for every non-root v (every node is then its own preferred path).
// Exposes: LinkCut(n), set(u, x), add(u, x), path_sum(u, v), connected(u, v), link(u, v), cut(u, v),
//   find_root(u), make_root(u), access(u) (returns the last node it splayed: the LCA of u and the previous
//   access with a fixed root).
// Complexity: O(log n) amortized per operation (access lemma + heavy-light counting); 29 bytes per node.
// Main trap: is_root(x) means "top of x's splay tree", not "root of the real tree"; push every ancestor in
//   the splay tree before rotating; make_root needs the reversal flip.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/link-cut-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/link-cut-tree/dynamictreevertexaddpathsum/

#include <algorithm>
#include <array>
#include <iostream>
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
    // the path 1 - 2 - 3 with values 1, 2, 3
    LinkCut lct(3);
    for (int v = 1; v <= 3; ++v) lct.set(v, v);
    lct.link(1, 2), lct.link(2, 3);
    cout << lct.path_sum(1, 3) << '\n';                    // 6
    lct.add(2, 5);
    cout << lct.path_sum(3, 1) << '\n';                    // 11
    lct.cut(1, 2);
    cout << lct.connected(1, 3) << ' ' << lct.link(1, 3) << ' ' << lct.path_sum(1, 2) << '\n';  // 0 1 11
    return 0;
}
