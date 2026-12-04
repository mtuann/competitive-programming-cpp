// Stress test for link-cut-tree.cpp.
// 1. Random link / cut / set / add / path_sum / connected / find_root / LCA (access(u), then access(v) with a
//    fixed root) on small forests against a brute-force forest (adjacency sets, DFS for paths). Failed link /
//    cut must return false and change nothing.
// 2. After every operation the whole structure is checked: splay child / parent pointers agree, every sum is
//    the sum of its splay subtree, and the represented forest read back from the splay trees (in-order with
//    the flips applied, plus path-parent pointers) has exactly the brute force's edges.
// 3. Cost: on paths and random trees with 2*10^5 nodes, adversarial sequences (alternating path ends,
//    repeated find_root from the far end after a sequential pass, a sweep of pairs (k, n + 1 - k), random
//    re-links) must keep the total "virtual depth" (the number of par steps to the top, the work access
//    does) of the touched nodes within 4 * (ops + n) * log2(n), checked after every operation.
//    Move-to-root and a find_root without its final splay fail here.
#define main template_demo_main
#include "link-cut-tree.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <cstdio>
#include <functional>
#include <random>
#include <set>
#include <utility>

static mt19937_64 rng(20261203);
static int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Brute {
    int n;
    vector<set<int>> adj;
    vector<long long> val;
    explicit Brute(int n_) : n(n_), adj(n_ + 1), val(n_ + 1, 0) {}
    vector<int> path(int u, int v) {  // vertices from u to v, empty if not connected
        vector<int> from(n + 1, -1), st{u};
        from[u] = 0;
        while (!st.empty()) {
            int x = st.back();
            st.pop_back();
            for (int y : adj[x])
                if (from[y] == -1) from[y] = x, st.push_back(y);
        }
        if (from[v] == -1) return {};
        vector<int> p;
        for (int x = v; x; x = from[x]) p.push_back(x);
        return p;
    }
    bool connected(int u, int v) { return !path(u, v).empty(); }
};

// The represented forest read back from the splay trees: parent of x = predecessor of x in its splay tree's
// in-order (flips applied), or the path-parent of that splay tree if x is first.
static vector<int> represented_parent(LinkCut& t, int n) {
    vector<int> rp(n + 1, -1);
    for (int r = 1; r <= n; ++r) {
        if (!t.is_root(r)) continue;
        vector<int> order;
        // iterative in-order; f = XOR of rev over the strict ancestors (eager flips: own children are right)
        vector<pair<int, int>> st;
        function<void(int, int)> go = [&](int v, int f) {
            if (!v) return;
            int a = t.ch[v][f], b = t.ch[v][f ^ 1];
            int g = f ^ t.rev[v];
            go(a, g);
            order.push_back(v);
            go(b, g);
        };
        go(r, 0);
        rp[order[0]] = t.par[r];
        for (size_t i = 1; i < order.size(); ++i) rp[order[i]] = order[i - 1];
    }
    return rp;
}

static void check(LinkCut& t, Brute& b) {
    int n = b.n;
    assert(t.ch[0][0] == 0 && t.ch[0][1] == 0 && t.sum[0] == 0);
    for (int x = 1; x <= n; ++x) {
        for (int k = 0; k < 2; ++k)
            if (t.ch[x][k]) assert(t.par[t.ch[x][k]] == x);
        assert(t.sum[x] == t.sum[t.ch[x][0]] + t.val[x] + t.sum[t.ch[x][1]]);
        assert(t.val[x] == b.val[x]);
    }
    vector<int> rp = represented_parent(t, n);
    set<pair<int, int>> got, want;
    for (int x = 1; x <= n; ++x) {
        assert(rp[x] >= 0);
        if (rp[x]) got.insert({min(x, rp[x]), max(x, rp[x])});
        for (int y : b.adj[x])
            if (x < y) want.insert({x, y});
    }
    assert(got == want);
}

static void random_test(int n, int ops, bool build_static) {
    LinkCut t(n);
    Brute b(n);
    for (int v = 1; v <= n; ++v) {
        long long x = rnd(0, 20);
        t.set(v, x), b.val[v] = x;
    }
    if (build_static) {  // O(n) build: par[v] = parent of v in a random tree rooted at 1
        for (int v = 2; v <= n; ++v) {
            int p = rnd(1, v - 1);
            t.par[v] = p;
            b.adj[v].insert(p), b.adj[p].insert(v);
        }
    }
    check(t, b);
    for (int it = 0; it < ops; ++it) {
        int type = rnd(0, 7), u = rnd(1, n), v = rnd(1, n);
        if (type == 0 || type == 1) {  // link: half of the tries with u, v in one tree
            bool ok = !b.connected(u, v);
            assert(t.link(u, v) == ok);
            if (ok) b.adj[u].insert(v), b.adj[v].insert(u);
        } else if (type == 2) {  // cut: an existing edge most of the time
            if (!b.adj[u].empty() && rnd(0, 3)) v = *next(b.adj[u].begin(), rnd(0, (int)b.adj[u].size() - 1));
            bool ok = b.adj[u].count(v) > 0;
            assert(t.cut(u, v) == ok);
            if (ok) b.adj[u].erase(v), b.adj[v].erase(u);
        } else if (type == 3) {
            long long x = rnd(-5, 5);
            t.add(u, x), b.val[u] += x;
        } else if (type == 4) {
            long long x = rnd(0, 20);
            t.set(u, x), b.val[u] = x;
        } else if (type == 5) {
            vector<int> p = b.path(u, v);
            if (!p.empty()) {
                long long s = 0;
                for (int x : p) s += b.val[x];
                assert(t.path_sum(u, v) == s);
            }
        } else if (type == 6) {
            assert(t.connected(u, v) == b.connected(u, v));
        } else if (type == 7) {
            int r = t.find_root(u);
            assert(b.connected(u, r));
            assert(t.find_root(r) == r);
        }
        if (type == 7 && b.connected(u, v)) {  // LCA with a fixed root: access(u), then access(v) returns it
            int r = rnd(1, n);
            if (b.connected(r, u)) {
                t.make_root(r), t.access(u);
                int got = t.access(v);
                vector<int> pu = b.path(r, u), pv = b.path(r, v);  // u ... r and v ... r
                set<int> on(pu.begin(), pu.end());
                int want = 0;
                for (int x : pv)
                    if (on.count(x)) { want = x; break; }
                assert(got == want);
            }
        }
        check(t, b);
    }
}

static long long vdepth(LinkCut& t, int x) {
    long long d = 0;
    for (; t.par[x]; x = t.par[x]) ++d;
    return d;
}

// Total virtual depth of the nodes an operation touches, measured before it (and the root find_root returns,
// measured after it): proportional to the rotations and walk steps the operation makes.
static void cost_test(int n, int ops, int shape) {
    LinkCut t(n);
    for (int v = 1; v <= n; ++v) t.set(v, v);
    if (shape <= 2) {
        for (int v = 2; v <= n; ++v) t.par[v] = v - 1;  // a path, built in O(n)
        if (shape == 1)
            for (int v = 1; v <= n; ++v) t.access(v);  // a sequential pass leaves the root deep in its splay tree
    } else {
        for (int v = 2; v <= n; ++v) t.par[v] = rnd(max(1, v - 3), v - 1);  // a long random tree
    }
    long long work = 0;
    for (int it = 0; it < ops; ++it) {
        if (shape == 0) {  // alternating ends of a path (Library Checker issue 1216)
            int u = it % 2 ? n : 1, v = n + 1 - u;
            work += vdepth(t, u) + vdepth(t, v);
            assert(t.path_sum(u, v) == (long long)n * (n + 1) / 2);
        } else if (shape == 1) {  // the root of a path, found again and again from the far end
            work += vdepth(t, n);
            int r = t.find_root(n);
            work += vdepth(t, r);
        } else if (shape == 2) {  // sweeping pairs (k, n + 1 - k): sequential access, fatal for move-to-root
            int u = it % n + 1, v = n + 1 - u;
            work += vdepth(t, u) + vdepth(t, v);
            t.path_sum(u, v);
        } else {  // random path sums and re-links on a long tree
            int u = rnd(1, n), v = rnd(1, n);
            work += vdepth(t, u) + vdepth(t, v);
            if (it % 4 == 0 && u != 1) {
                // move u's subtree under a node outside it: cut from its current parent and link elsewhere
                t.make_root(1);
                t.access(u);
                int p = t.ch[u][0];
                while (t.push(p), t.ch[p][1]) p = t.ch[p][1];  // predecessor of u on the path = its parent
                t.splay(p);
                assert(t.cut(u, p));
                int w = rnd(1, n);
                if (!t.link(u, w)) assert(t.link(u, p));
            } else {
                t.path_sum(u, v);
            }
        }
        // checked as it goes, so a quadratic bug fails fast instead of running into the time limit; the n
        // extra operations pay for the starting potential (a path: about n log2 n)
        assert(work <= 4.0 * log2((double)n) * (it + 1 + n));
    }
    printf("cost shape %d: n = %d, %d ops, work %lld, %.2f per op per log2 n\n", shape, n, ops, work, work / (ops * log2((double)n)));
}

int main() {
    for (int round = 0; round < 300; ++round) random_test(rnd(1, 8), 60, round % 2);
    for (int round = 0; round < 30; ++round) random_test(rnd(20, 60), 300, round % 2);
    // the template's demo
    {
        LinkCut t(3);
        for (int v = 1; v <= 3; ++v) t.set(v, v);
        assert(t.link(1, 2) && t.link(2, 3) && !t.link(3, 1) && !t.link(2, 2));
        assert(t.path_sum(1, 3) == 6);
        t.add(2, 5);
        assert(t.path_sum(3, 1) == 11);
        assert(!t.cut(1, 3) && t.cut(1, 2) && !t.cut(1, 2));
        assert(!t.connected(1, 3) && t.link(1, 3) && t.path_sum(1, 2) == 11);
    }
    cost_test(200000, 200000, 0);
    cost_test(200000, 200000, 1);
    cost_test(200000, 200000, 2);
    cost_test(200000, 100000, 3);
    puts("link-cut-tree: all tests passed");
    return 0;
}
