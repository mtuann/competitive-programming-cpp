// Stress test for link-cut-tree-subtree-sum.cpp: random link / cut / add / subtree_sum(v, p) / component_sum on
// small forests against a brute-force forest; after every operation the arrays are checked (child / parent
// pointers, sum = val + virt over the splay subtree, virt[x] = the sums of the splay trees hanging from x).
// Then a long path with 2*10^5 vertices and side sums of every edge, against prefix sums.
#define main template_demo_main
#include "link-cut-tree-subtree-sum.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>
#include <set>

static mt19937_64 rng(4242);
static int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Brute {
    int n;
    vector<set<int>> adj;
    vector<long long> val;
    explicit Brute(int n_) : n(n_), adj(n_ + 1), val(n_ + 1, 0) {}
    // sum of the part containing v after removing the edge to p's side: DFS from v never entering `block`
    long long side(int v, int block) {
        vector<int> seen(n + 1, 0), st{v};
        seen[v] = 1;
        long long s = 0;
        while (!st.empty()) {
            int x = st.back();
            st.pop_back();
            s += val[x];
            for (int y : adj[x])
                if (!seen[y] && y != block) seen[y] = 1, st.push_back(y);
        }
        return s;
    }
    vector<int> path(int u, int v) {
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
        return p;  // v ... u
    }
};

static void check(LinkCutSubtree& t, int n) {
    vector<long long> hang(n + 1, 0);
    for (int x = 1; x <= n; ++x)
        if (t.is_root(x) && t.par[x]) hang[t.par[x]] += t.sum[x];
    for (int x = 1; x <= n; ++x) {
        for (int k = 0; k < 2; ++k)
            if (t.ch[x][k]) assert(t.par[t.ch[x][k]] == x);
        assert(t.virt[x] == hang[x]);
        assert(t.sum[x] == t.sum[t.ch[x][0]] + t.sum[t.ch[x][1]] + t.val[x] + t.virt[x]);
    }
}

int main() {
    for (int round = 0; round < 400; ++round) {
        int n = round < 300 ? rnd(1, 8) : rnd(20, 50), ops = round < 300 ? 60 : 300;
        LinkCutSubtree t(n);
        Brute b(n);
        for (int v = 1; v <= n; ++v) {
            long long x = rnd(0, 9);
            t.add(v, x), b.val[v] = x;
        }
        for (int it = 0; it < ops; ++it) {
            int type = rnd(0, 5), u = rnd(1, n), v = rnd(1, n);
            if (type <= 1) {
                bool ok = b.path(u, v).empty();
                assert(t.link(u, v) == ok);
                if (ok) b.adj[u].insert(v), b.adj[v].insert(u);
            } else if (type == 2) {
                if (!b.adj[u].empty() && rnd(0, 3)) v = *next(b.adj[u].begin(), rnd(0, (int)b.adj[u].size() - 1));
                bool ok = b.adj[u].count(v) > 0;
                assert(t.cut(u, v) == ok);
                if (ok) b.adj[u].erase(v), b.adj[v].erase(u);
            } else if (type == 3) {
                long long x = rnd(-5, 5);
                t.add(u, x), b.val[u] += x;
            } else if (type == 4) {
                vector<int> q = b.path(u, v);  // v ... u
                if (!q.empty()) {
                    // the subtree of v in the tree rooted at u: v's side of the edge to its neighbor q[1] towards u
                    long long want = q.size() == 1 ? b.side(v, 0) : b.side(v, q[1]);
                    assert(t.subtree_sum(v, u) == want);
                }
            } else {
                assert(t.component_sum(u) == b.side(u, 0));
            }
            check(t, n);
        }
    }
    // a long path: the side of v of the edge (v, v + 1) is val[1] + ... + val[v]
    {
        int n = 200000;
        LinkCutSubtree t(n);
        vector<long long> pre(n + 1, 0);
        for (int v = 1; v <= n; ++v) t.add(v, v % 7), pre[v] = pre[v - 1] + v % 7;
        for (int v = 1; v < n; ++v) assert(t.link(v, v + 1));
        for (int k = 0; k < 200000; ++k) {
            int v = rnd(1, n - 1);
            assert(t.subtree_sum(v, v + 1) == pre[v]);
            assert(t.subtree_sum(v + 1, v) == pre[n] - pre[v]);
        }
    }
    puts("link-cut-tree-subtree-sum: all tests passed");
    return 0;
}
