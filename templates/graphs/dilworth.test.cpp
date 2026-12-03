// Stress test: transitive_closure, dilworth and mirsky_levels vs brute force on random DAGs, vertices 1..n.
// Claims checked: (1) the closure equals reachability by DFS; (2) chains partition 1..n, each chain is increasing in
// the order; (3) the antichain is pairwise incomparable; (4) width == number of chains == size of the antichain ==
// the brute-force largest antichain (all subsets); (5) Mirsky: the largest level == the longest chain (brute DP over
// the closure) and every level is an antichain; (6) the X-shaped DAG of the page: 3 vertex-disjoint paths, width 2;
// (7) n = 500 (a dense random DAG and a chain with all chords) runs fast.
#define main template_demo_main
#include "dilworth.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

static mt19937_64 rng(4298);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static vector<vector<int>> random_dag(int n, int m) {
    vector<int> lab(n + 1);
    iota(lab.begin(), lab.end(), 0);
    shuffle(lab.begin() + 1, lab.end(), rng);
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m && n >= 2; ++i) {
        int a = rnd(1, n - 1), b = rnd(a + 1, n);
        adj[lab[a]].push_back(lab[b]);
    }
    return adj;
}

static void check(int n, const vector<vector<int>> &adj, bool brute = true) {
    vector<bitset<MAXN>> less = transitive_closure(adj);
    for (int s = 1; s <= n; ++s) {  // (1) DFS reachability
        vector<char> vis(n + 1, 0);
        vector<int> st;
        for (int v : adj[s]) if (!vis[v]) vis[v] = 1, st.push_back(v);
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (int v : adj[u]) if (!vis[v]) vis[v] = 1, st.push_back(v);
        }
        for (int v = 1; v <= n; ++v) assert(less[s][v] == (vis[v] == 1));
    }
    DilworthResult r = dilworth(less);
    vector<char> seen(n + 1, 0);
    for (const auto &c : r.chains) {
        for (size_t i = 0; i < c.size(); ++i) {
            assert(!seen[c[i]]);
            seen[c[i]] = 1;
            if (i + 1 < c.size()) assert(less[c[i]][c[i + 1]]);
        }
    }
    for (int v = 1; v <= n; ++v) assert(seen[v]);
    for (int a : r.antichain)
        for (int b : r.antichain) assert(!less[a][b]);
    assert(r.width == static_cast<int>(r.chains.size()));
    assert(r.width == static_cast<int>(r.antichain.size()));
    vector<int> level = mirsky_levels(adj);
    int h = *max_element(level.begin() + 1, level.end());
    for (int a = 1; a <= n; ++a)
        for (int b = 1; b <= n; ++b)
            if (level[a] == level[b]) assert(!less[a][b]);
    if (!brute) return;
    int best = 0;  // (4) largest antichain over all subsets
    for (int mask = 1; mask < (1 << n); ++mask) {
        bool ok = true;
        for (int a = 0; a < n && ok; ++a)
            if (mask >> a & 1)
                for (int b = 0; b < n && ok; ++b)
                    if ((mask >> b & 1) && less[a + 1][b + 1]) ok = false;
        if (ok) best = max(best, __builtin_popcount(mask));
    }
    assert(r.width == best);
    vector<int> chain(n + 1, 1);  // (5) longest chain: vertices sorted by number of predecessors
    vector<int> ord(n);
    iota(ord.begin(), ord.end(), 1);
    auto preds = [&](int v) { int c = 0; for (int u = 1; u <= n; ++u) c += less[u][v]; return c; };
    sort(ord.begin(), ord.end(), [&](int a, int b) { return preds(a) < preds(b); });
    int longest = 0;
    for (int v : ord) {
        for (int u = 1; u <= n; ++u) if (less[u][v]) chain[v] = max(chain[v], chain[u] + 1);
        longest = max(longest, chain[v]);
    }
    assert(h == longest);
}

int main() {
    {  // (6) X shape: 1 -> 3, 2 -> 3, 3 -> 4, 3 -> 5
        vector<vector<int>> adj(6);
        adj[1] = {3}, adj[2] = {3}, adj[3] = {4, 5};
        DilworthResult r = dilworth(transitive_closure(adj));
        assert(r.width == 2);
        assert(r.antichain == (vector<int>{4, 5}));
        check(5, adj);
        // CTSC 2008 sample: 1 -> 2, 3 -> 4, 3 -> 2, 4 -> 2: width 2
        vector<vector<int>> s(5);
        s[1] = {2}, s[3] = {4, 2}, s[4] = {2};
        assert(dilworth(transitive_closure(s)).width == 2);
    }
    for (int t = 0; t < 2000; ++t) {
        int n = rnd(1, 10), m = rnd(0, 18);
        check(n, random_dag(n, m));
    }
    check(500, random_dag(500, 20000), false);
    {
        int n = 500;
        vector<vector<int>> adj(n + 1);
        for (int u = 1; u <= n; ++u)
            for (int v = n; v > u; --v) adj[u].push_back(v);
        DilworthResult r = dilworth(transitive_closure(adj));
        assert(r.width == 1);
        check(n, adj, false);
    }
    cout << "dilworth: all tests passed\n";
    return 0;
}
