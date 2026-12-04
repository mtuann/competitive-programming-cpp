// Stress test: SteinerTree against a brute force (every vertex set that contains the terminals, MST of the induced
// subgraph) on random graphs with n <= 9, repeated edges, self-loops, zero weights, repeated terminals and
// disconnected graphs; tree_edges() must connect the terminals with exactly the optimal cost; the page's worked
// example (answer 12, dp[{1,2}][4] = 8, the full mask merges at the non-terminal 4) and the Luogu P6192 sample
// (answer 11).
#define main template_demo_main
#include "steiner-tree.cpp"
#undef main

#include <cassert>
#include <map>
#include <numeric>
#include <random>
#include <tuple>

mt19937_64 rng(20261203);
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct DSU {
    vector<int> p;
    explicit DSU(int n) : p(n + 1) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) { a = find(a), b = find(b); if (a == b) return false; p[a] = b; return true; }
};

using E = tuple<int, int, long long>;

long long brute(int n, vector<E> edges, const vector<int>& term) {
    if (term.empty()) return 0;
    sort(edges.begin(), edges.end(), [](const E& a, const E& b) { return get<2>(a) < get<2>(b); });
    long long best = SteinerTree::INF;
    for (int mask = 0; mask < 1 << n; ++mask) {
        bool ok = true;
        for (int t : term) ok = ok && (mask >> (t - 1) & 1);
        if (!ok) continue;
        DSU d(n);
        long long cost = 0;
        for (auto [u, v, w] : edges)
            if ((mask >> (u - 1) & 1) && (mask >> (v - 1) & 1) && d.unite(u, v)) cost += w;
        for (int v = 1; v <= n; ++v)
            if ((mask >> (v - 1) & 1) && d.find(v) != d.find(term[0])) ok = false;
        if (ok) best = min(best, cost);
    }
    return best;
}

// The edges returned must exist, connect every terminal, and cost exactly `want` (cheapest parallel edge each).
void check_tree(int n, const vector<E>& edges, const vector<int>& term, const vector<pair<int, int>>& tree, long long want) {
    map<pair<int, int>, long long> cheapest;
    for (auto [u, v, w] : edges) {
        pair<int, int> key{min(u, v), max(u, v)};
        if (!cheapest.count(key) || w < cheapest[key]) cheapest[key] = w;
    }
    DSU d(n);
    long long cost = 0;
    for (auto e : tree) {
        assert(e.first < e.second && cheapest.count(e));
        cost += cheapest[e], d.unite(e.first, e.second);
    }
    for (int t : term) assert(d.find(t) == d.find(term[0]));
    assert(cost == want);
}

int main() {
    {   // worked example of the page: terminals 1, 2, 3; the optimum merges at the non-terminal 4
        vector<E> edges = {{1, 5, 2}, {5, 4, 2}, {1, 4, 5}, {2, 4, 4}, {3, 4, 4}, {1, 2, 7}, {2, 3, 7}, {3, 6, 2}, {1, 6, 9}};
        SteinerTree st(6);
        for (auto [u, v, w] : edges) st.add_edge(u, v, w);
        assert(st.solve({1, 2, 3}) == 12);
        assert(st.dp[0b011][4] == 8 && st.split[0b011][4] == 0b001 && st.dp[0b011][1] == 7);
        assert(st.dp[0b111][4] == 12 && st.root == 1 && st.split[0b111][4] == 0b101 && st.dp[0b110][4] == 8);
        assert(st.dp[0b001][4] == 4 && st.from[0b001][4] == 5);
        assert((st.tree_edges() == vector<pair<int, int>>{{1, 5}, {2, 4}, {3, 4}, {4, 5}}));
        check_tree(6, edges, {1, 2, 3}, st.tree_edges(), 12);
        assert(brute(6, edges, {1, 2, 3}) == 12);
    }
    {   // Luogu P6192 sample
        vector<E> edges = {{1, 2, 3}, {2, 3, 2}, {4, 3, 9}, {2, 6, 2}, {4, 5, 3}, {6, 5, 2}, {7, 6, 4}};
        SteinerTree st(7);
        for (auto [u, v, w] : edges) st.add_edge(u, v, w);
        assert(st.solve({2, 4, 7, 5}) == 11);
        check_tree(7, edges, {2, 4, 7, 5}, st.tree_edges(), 11);
    }
    {   // k = 0, k = 1, disconnected terminals
        SteinerTree st(3);
        st.add_edge(1, 2, 5);
        assert(st.solve({}) == 0 && st.tree_edges().empty());
        assert(st.solve({3}) == 0 && st.tree_edges().empty());
        assert(st.solve({1, 3}) == SteinerTree::INF && st.tree_edges().empty());
        assert(st.solve({2, 1, 2}) == 5);
    }
    int checked = 0;
    for (int it = 0; it < 20000; ++it) {
        int n = rnd(1, 9), m = rnd(0, 14), k = rnd(1, min(n, 5));
        int W = it % 3 == 0 ? 2 : 20;  // small weights: many ties and zero edges
        vector<E> edges;
        for (int i = 0; i < m; ++i) {
            int u = rnd(1, n), v = it % 5 == 0 ? rnd(1, n) : rnd(1, n);
            if (u == v && it % 7) continue;  // self-loops only sometimes
            edges.push_back({u, v, rnd(0, W)});
        }
        vector<int> term(k);
        for (int& t : term) t = rnd(1, n);  // repeats allowed
        SteinerTree st(n);
        for (auto [u, v, w] : edges) st.add_edge(u, v, w);
        long long got = st.solve(term), want = brute(n, edges, term);
        assert(got == want);
        if (got < SteinerTree::INF) check_tree(n, edges, term, st.tree_edges(), got), ++checked;
        // dp[S][v] is the optimum for the terminals of S plus v
        int S = rnd(1, (1 << k) - 1), v = rnd(1, n);
        vector<int> sub = {v};
        for (int i = 0; i < k; ++i)
            if (S >> i & 1) sub.push_back(term[i]);
        assert(st.dp[S][v] == brute(n, edges, sub));
    }
    printf("steiner-tree: all tests passed (%d trees checked)\n", checked);
    return 0;
}
