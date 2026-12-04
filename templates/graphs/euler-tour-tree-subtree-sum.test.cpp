// Stress test for euler-tour-tree-subtree-sum.cpp.
// 1. Random link / cut / add / reroot / subtree_sum(v, p) / component_sum / component_size / connected on small
//    forests against a brute-force forest (adjacency sets, DFS). Failed link / cut must return false and change
//    nothing. After every operation the whole state is checked: child / parent pointers, sizes, sums, the heap
//    order of the priorities, and every tour read back in order must be a closed walk of its tree that uses each
//    arc of the tree exactly once and visits every vertex token while standing on that vertex.
// 2. A path of 2*10^5 vertices built by links in a shuffled and in increasing order, side sums of every edge against prefix sums,
//    then random edge moves on a random tree of 2*10^5 vertices; the treap depth must stay logarithmic.
#define main template_demo_main
#include "euler-tour-tree-subtree-sum.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <map>
#include <numeric>
#include <set>

static mt19937_64 rng64(4242);
static int rnd(int lo, int hi) { return lo + (int)(rng64() % (unsigned long long)(hi - lo + 1)); }

struct Brute {
    int n;
    vector<set<int>> adj;
    vector<long long> val;
    explicit Brute(int n_) : n(n_), adj(n_ + 1), val(n_ + 1, 0) {}
    vector<int> comp(int v, int block = 0) const {  // the part of v's tree not entered through `block`
        vector<int> seen(n + 1, 0), st{v}, out;
        seen[v] = 1;
        while (!st.empty()) {
            int x = st.back();
            st.pop_back();
            out.push_back(x);
            for (int y : adj[x])
                if (!seen[y] && y != block) seen[y] = 1, st.push_back(y);
        }
        return out;
    }
    long long side(int v, int block) const {
        long long s = 0;
        for (int x : comp(v, block)) s += val[x];
        return s;
    }
    bool connected(int u, int v) const {
        for (int x : comp(u))
            if (x == v) return true;
        return false;
    }
};

// token -> (u, v): vertex token u is (u, u), arc token u -> v is (u, v)
static map<int, pair<int, int>> token_meaning(const EulerTourTree& t) {
    map<int, pair<int, int>> m;
    for (int u = 1; u <= t.n; ++u) m[u] = {u, u};
    for (auto& [k, x] : t.arc) m[x] = {(int)(k >> 32), (int)(uint32_t)k};
    return m;
}

static int depth_of(const EulerTourTree& t, int x) {
    int d = 0;
    for (; t.P[x]; x = t.P[x]) ++d;
    return d;
}

static void check(const EulerTourTree& t, const Brute& b) {
    auto meaning = token_meaning(t);
    assert(t.sz[0] == 0 && t.sum[0] == 0);
    for (auto& [x, uv] : meaning) {
        (void)uv;
        for (int c : {t.L[x], t.R[x]})
            if (c) {
                assert(t.P[c] == x);
                assert(meaning.count(c));
                assert(t.pri[c] <= t.pri[x]);  // treap heap order
            }
        if (t.P[x]) assert(t.L[t.P[x]] == x || t.R[t.P[x]] == x);
        assert(t.sz[x] == 1 + t.sz[t.L[x]] + t.sz[t.R[x]]);
        assert(t.sum[x] == t.val[x] + t.sum[t.L[x]] + t.sum[t.R[x]]);
        if (uv.first != uv.second) assert(t.val[x] == 0);
        else assert(t.val[x] == b.val[uv.first]);
    }
    // every tour, in order
    set<int> seen_root;
    for (int u = 1; u <= b.n; ++u) {
        int r = t.root(u);
        if (seen_root.count(r)) continue;
        seen_root.insert(r);
        vector<int> order;
        vector<int> st;
        for (int x = r; x || !st.empty();) {
            if (x) st.push_back(x), x = t.L[x];
            else x = st.back(), st.pop_back(), order.push_back(x), x = t.R[x];
        }
        vector<int> comp = b.comp(u);
        set<int> verts(comp.begin(), comp.end());
        set<pair<int, int>> arcs_want, arcs_got, verts_got;
        for (int x : comp)
            for (int y : b.adj[x]) arcs_want.insert({x, y});
        int start = meaning.at(order[0]).first, cur = start;
        for (int x : order) {
            auto [a, c] = meaning.at(x);
            assert(cur == a);  // the walk stands on a
            if (a == c) verts_got.insert({a, a});
            else assert(arcs_got.insert({a, c}).second), cur = c;
        }
        assert(cur == start);  // closed walk
        assert(arcs_got == arcs_want);
        assert(verts_got.size() == verts.size());
        for (int x : comp) assert(verts_got.count({x, x}));
        assert((int)order.size() == 3 * (int)comp.size() - 2);
    }
}

static void random_rounds(int rounds, int max_n, int ops) {
    for (int round = 0; round < rounds; ++round) {
        int n = rnd(1, max_n);
        EulerTourTree t(n);
        Brute b(n);
        for (int v = 1; v <= n; ++v) {
            long long x = rnd(0, 20);
            t.add(v, x), b.val[v] += x;
        }
        check(t, b);
        for (int op = 0; op < ops; ++op) {
            int type = rnd(0, 6), u = rnd(1, n), v = rnd(1, n);
            if (type <= 1) {  // link
                bool want = !b.connected(u, v);
                assert(t.link(u, v) == want);
                if (want) b.adj[u].insert(v), b.adj[v].insert(u);
            } else if (type == 2) {  // cut: an edge most of the time, else a random pair
                if (rnd(0, 3) && !b.adj[u].empty()) v = *next(b.adj[u].begin(), rnd(0, (int)b.adj[u].size() - 1));
                bool want = b.adj[u].count(v) > 0;
                assert(t.cut(u, v) == want);
                if (want) b.adj[u].erase(v), b.adj[v].erase(u);
            } else if (type == 3) {
                long long x = rnd(-5, 30);
                t.add(u, x), b.val[u] += x;
            } else if (type == 4) {
                t.reroot(u);
                assert(t.index(u) == 0);
            } else if (type == 5) {  // subtree sums of an edge of u, both ways
                if (!b.adj[u].empty()) {
                    int p = *next(b.adj[u].begin(), rnd(0, (int)b.adj[u].size() - 1));
                    assert(t.subtree_sum(u, p) == b.side(u, p));
                    assert(t.subtree_sum(p, u) == b.side(p, u));
                }
            } else {
                assert(t.connected(u, v) == b.connected(u, v));
                assert(t.component_sum(u) == b.side(u, 0));
                assert(t.component_size(u) == (int)b.comp(u).size());
            }
            check(t, b);
        }
    }
}

static int max_depth(const EulerTourTree& t) {
    int d = 0;
    for (int x = 1; x < (int)t.L.size(); ++x) d = max(d, depth_of(t, x));
    return d;
}

static void big() {
    const int n = 200000;
    // a path 1 - 2 - ... - n, edges linked in a shuffled order, then in increasing order (token ids then grow
    // along the tour: priorities taken from the ids, or all equal, give a linear depth here)
    for (int shuffled = 1; shuffled >= 0; --shuffled) {
        EulerTourTree t(n);
        vector<long long> pre(n + 1, 0);
        for (int v = 1; v <= n; ++v) {
            long long x = rnd(0, 1000000000);
            t.add(v, x), pre[v] = pre[v - 1] + x;
        }
        vector<int> order(n - 1);
        iota(order.begin(), order.end(), 1);
        if (shuffled) shuffle(order.begin(), order.end(), rng64);
        for (int v : order) assert(t.link(v, v + 1));
        int d = max_depth(t);
        printf("path (%s links): max treap depth %d over %zu tokens\n", shuffled ? "shuffled" : "sequential", d, t.L.size() - 1);
        assert(d <= 6 * (int)log2(3.0 * n));
        for (int v = 1; v < n; ++v) {
            assert(t.subtree_sum(v, v + 1) == pre[v]);
            assert(t.subtree_sum(v + 1, v) == pre[n] - pre[v]);
        }
        assert(t.component_size(1) == n);
    }
    // a random tree, then random edge moves: the edges are always {c, par[c]} for c = 2..n; cut one and link c to a
    // vertex of the other part (or back to its old neighbor)
    {
        EulerTourTree t(n);
        vector<int> par(n + 1, 0);
        for (int v = 2; v <= n; ++v) par[v] = rnd(1, v - 1), assert(t.link(v, par[v]));
        long long total = 0;
        for (int it = 0; it < 100000; ++it) {
            int c = rnd(2, n), p = par[c];
            assert(t.cut(c, p));
            int w = rnd(1, n);
            if (t.connected(w, c)) w = p;  // inside c's part: hang it back
            assert(t.link(c, w));
            par[c] = w;
            t.add(rnd(1, n), 1), ++total;
            assert(t.component_size(c) == n && t.component_sum(c) == total);
        }
        int d = max_depth(t);
        assert(d <= 6 * (int)log2(3.0 * n));
        printf("moves: max treap depth %d, arcs reused, %zu tokens allocated\n", d, t.L.size() - 1);
    }
}

int main() {
    random_rounds(250, 7, 30);
    random_rounds(25, 12, 120);
    big();
    printf("ok\n");
    return 0;
}
