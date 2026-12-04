// Stress test for yen-k-shortest-simple-paths.cpp: on random directed graphs with up to 7 vertices and 12 edges
// (parallel edges, self-loops, zero weights, s == t, unreachable t), the lengths must equal the k smallest lengths of
// all simple s-t paths listed by a DFS (with multiplicity: parallel edges give different paths), and every returned
// path must be simple, follow its edge ids from s to t, have the stated length, and differ from the others.
// Also: the page's example and a 60-vertex grid-like DAG with k = 200 (time).
#define main template_demo_main
#include "yen-k-shortest-simple-paths.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

struct E {
    int u, v;
    long long w;
};

void dfs(int x, int t, long long len, vector<char> &seen, const vector<E> &es, vector<long long> &out) {
    if (x == t) {
        out.push_back(len);
        return;
    }
    for (auto &e : es)
        if (e.u == x && !seen[e.v]) {
            seen[e.v] = 1;
            dfs(e.v, t, len + e.w, seen, es, out);
            seen[e.v] = 0;
        }
}

void check(int n, const vector<E> &es, int s, int t, int k) {
    YenKsp g(n);
    for (auto &e : es) g.add_edge(e.u, e.v, e.w);
    auto got = g.solve(s, t, k);
    vector<long long> all;
    vector<char> seen(n + 1, 0);
    seen[s] = 1;
    dfs(s, t, 0, seen, es, all);
    sort(all.begin(), all.end());
    if (static_cast<int>(all.size()) > k) all.resize(k);
    assert(got.size() == all.size());
    set<vector<int>> distinct;
    for (size_t i = 0; i < got.size(); ++i) {
        auto &P = got[i];
        assert(P.len == all[i]);
        assert(P.v.front() == s && P.v.back() == t && P.v.size() == P.e.size() + 1);
        long long len = 0;
        for (size_t j = 0; j < P.e.size(); ++j) {
            auto &e = es[P.e[j]];
            assert(e.u == P.v[j] && e.v == P.v[j + 1]);
            len += e.w;
        }
        assert(len == P.len);
        vector<int> vs = P.v;
        sort(vs.begin(), vs.end());
        assert(unique(vs.begin(), vs.end()) == vs.end());
        assert(distinct.insert(P.e).second);
    }
}

int main() {
    // the page's example graph: simple paths 1 -> 5 have lengths 5 6 6 7 8 and no more (the walks of length 8 via 4 -> 2 repeat a vertex)
    {
        vector<E> es = {{1, 2, 1}, {1, 3, 3}, {2, 3, 1}, {2, 4, 3}, {3, 4, 1}, {3, 5, 5}, {4, 5, 2}, {4, 2, 1}};
        YenKsp g(5);
        for (auto &e : es) g.add_edge(e.u, e.v, e.w);
        auto got = g.solve(1, 5, 10);
        vector<long long> lens;
        for (auto &P : got) lens.push_back(P.len);
        assert((lens == vector<long long>{5, 6, 6, 7, 8}));
        check(5, es, 1, 5, 10);
    }
    mt19937_64 rng(20261203);
    auto rnd = [&](long long lo, long long hi) { return lo + static_cast<long long>(rng() % static_cast<unsigned long long>(hi - lo + 1)); };
    for (int it = 0; it < 5000; ++it) {
        int n = static_cast<int>(rnd(1, 7));
        int m = static_cast<int>(rnd(0, 12));
        vector<E> es;
        for (int i = 0; i < m; ++i) es.push_back({static_cast<int>(rnd(1, n)), static_cast<int>(rnd(1, n)), rnd(0, 5)});
        check(n, es, static_cast<int>(rnd(1, n)), static_cast<int>(rnd(1, n)), static_cast<int>(rnd(1, 40)));
    }
    // a layered DAG: 12 layers of 5 vertices, all edges between consecutive layers (many simple paths)
    {
        int L = 12, W = 5, n = L * W + 2;
        YenKsp g(n);
        mt19937_64 r2(7);
        for (int j = 0; j < W; ++j) g.add_edge(n - 1, 1 + j, static_cast<long long>(r2() % 10));
        for (int l = 0; l + 1 < L; ++l)
            for (int a = 0; a < W; ++a)
                for (int b = 0; b < W; ++b) g.add_edge(1 + l * W + a, 1 + (l + 1) * W + b, static_cast<long long>(r2() % 10));
        for (int j = 0; j < W; ++j) g.add_edge(1 + (L - 1) * W + j, n, static_cast<long long>(r2() % 10));
        auto got = g.solve(n - 1, n, 200);
        assert(got.size() == 200);
        for (size_t i = 1; i < got.size(); ++i) assert(got[i - 1].len <= got[i].len);
    }
    puts("yen-k-shortest-simple-paths: all tests passed");
}
