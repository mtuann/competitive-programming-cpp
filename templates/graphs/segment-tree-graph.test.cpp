// Stress test: SegmentTreeGraph vs the same edges listed one by one (Bellman-Ford on n vertices), for all four edge
// kinds, with Dijkstra and with 0-1 BFS; the canonical cover (exact leaves, at most 2 log2(S) nodes); and the
// JOI Spring Camp 2023 Passport solution (two multi-source runs, then a run started from A_i + B_i - 1) against a
// BFS over the states "countries l..r can be entered".
#define main template_demo_main
#include "segment-tree-graph.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <map>
#include <random>
#include <set>
#include <tuple>

static mt19937_64 rng(20261204);
static int rnd(int a, int b) { return a + static_cast<int>(rng() % (b - a + 1)); }

// The cover of [l, r] is a set of disjoint nodes whose leaves are exactly l..r, and it is small.
static void check_cover(int n) {
    SegmentTreeGraph g(n);
    int h = 0;
    while ((1 << h) < g.S) ++h;
    for (int l = 1; l <= n; ++l)
        for (int r = l; r <= n; ++r) {
            vector<int> hit(n + 2, 0);
            int count = 0;
            g.cover(l, r, [&](int k) {
                ++count;
                int lo = k, hi = k;
                while (lo < g.S) lo = 2 * lo, hi = 2 * hi + 1;
                for (int x = lo; x <= hi; ++x) ++hit[x - g.S + 1];
            });
            for (int v = 1; v <= n; ++v) assert(hit[v] == (l <= v && v <= r ? 1 : 0));
            assert(count <= max(1, 2 * h));
        }
}

struct RangeEdge {
    int type;  // 0 vertex-vertex, 1 vertex-range, 2 range-vertex, 3 range-range
    int a, b, c, d;
    long long w;
};

static void check_paths(int n, const vector<RangeEdge> &es, int s, bool zero_one) {
    SegmentTreeGraph g(n);
    vector<tuple<int, int, long long>> flat;  // the same edges, listed one by one
    for (const RangeEdge &e : es) {
        if (e.type == 0) {
            g.add_edge(e.a, e.b, e.w);
            flat.emplace_back(e.a, e.b, e.w);
        } else if (e.type == 1) {
            g.add_vertex_to_range(e.a, e.b, e.c, e.w);
            for (int v = e.b; v <= e.c; ++v) flat.emplace_back(e.a, v, e.w);
        } else if (e.type == 2) {
            g.add_range_to_vertex(e.a, e.b, e.c, e.w);
            for (int u = e.a; u <= e.b; ++u) flat.emplace_back(u, e.c, e.w);
        } else {
            g.add_range_to_range(e.a, e.b, e.c, e.d, e.w);
            for (int u = e.a; u <= e.b; ++u)
                for (int v = e.c; v <= e.d; ++v) flat.emplace_back(u, v, e.w);
        }
    }
    vector<long long> d(n + 1, INF);
    d[s] = 0;
    for (int round = 1; round < n; ++round)
        for (auto [u, v, w] : flat)
            if (d[u] < INF && d[u] + w < d[v]) d[v] = d[u] + w;
    vector<long long> got = zero_one ? g.zero_one_bfs(s) : g.dijkstra_from(s);
    for (int v = 1; v <= n; ++v) assert(got[g.leaf(v)] == d[v]);
}

// JOI 2023 Spring Camp Passport: answers for every start X (-1 = impossible).
static vector<long long> passport(int n, const vector<int> &L, const vector<int> &R) {
    SegmentTreeGraph g(n);
    for (int i = 1; i <= n; ++i) g.add_range_to_vertex(L[i], R[i], i, 1);  // j in [L_i, R_i] -> i
    vector<long long> initA(g.node_count(), INF), initB(g.node_count(), INF);
    for (int i = 1; i <= n; ++i) {
        if (L[i] == 1) initA[g.leaf(i)] = 1;
        if (R[i] == n) initB[g.leaf(i)] = 1;
    }
    vector<long long> A = g.dijkstra(initA), B = g.dijkstra(initB);
    vector<long long> initD(g.node_count(), INF);
    for (int i = 1; i <= n; ++i)
        if (A[g.leaf(i)] < INF && B[g.leaf(i)] < INF) initD[g.leaf(i)] = A[g.leaf(i)] + B[g.leaf(i)] - 1;
    vector<long long> D = g.dijkstra(initD);
    vector<long long> ans(n + 1);
    for (int x = 1; x <= n; ++x) ans[x] = D[g.leaf(x)] >= INF ? -1 : D[g.leaf(x)];
    return ans;
}

// The same without A + B - 1: the junction passport is counted twice (the bug the page warns about).
static long long passport_double_count(int n, const vector<int> &L, const vector<int> &R, int x) {
    SegmentTreeGraph g(n);
    for (int i = 1; i <= n; ++i) g.add_range_to_vertex(L[i], R[i], i, 1);
    vector<long long> initA(g.node_count(), INF), initB(g.node_count(), INF);
    for (int i = 1; i <= n; ++i) {
        if (L[i] == 1) initA[g.leaf(i)] = 1;
        if (R[i] == n) initB[g.leaf(i)] = 1;
    }
    vector<long long> A = g.dijkstra(initA), B = g.dijkstra(initB);
    vector<long long> initD(g.node_count(), INF);
    for (int i = 1; i <= n; ++i)
        if (A[g.leaf(i)] < INF && B[g.leaf(i)] < INF) initD[g.leaf(i)] = A[g.leaf(i)] + B[g.leaf(i)];
    long long d = g.dijkstra(initD)[g.leaf(x)];
    return d >= INF ? -1 : d;
}

static long long passport_brute(int n, const vector<int> &L, const vector<int> &R, int x) {
    map<pair<int, int>, int> dist;  // state: the countries l..r can be entered
    deque<pair<int, int>> q;
    dist[{x, x}] = 0;
    q.push_back({x, x});
    while (!q.empty()) {
        auto [l, r] = q.front();
        q.pop_front();
        int d = dist[{l, r}];
        if (l == 1 && r == n) return d;
        for (int k = l; k <= r; ++k) {  // get the passport of country k
            pair<int, int> nxt{min(l, L[k]), max(r, R[k])};
            if (!dist.count(nxt)) {
                dist[nxt] = d + 1;
                q.push_back(nxt);
            }
        }
    }
    return -1;
}

static void check_passport(int n, const vector<int> &L, const vector<int> &R, const vector<long long> &expect = {}) {
    vector<long long> got = passport(n, L, R);
    for (int x = 1; x <= n; ++x) assert(got[x] == passport_brute(n, L, R, x));
    if (!expect.empty())
        for (int x = 1; x <= n; ++x) assert(got[x] == expect[x - 1]);
}

int main() {
    for (int n = 1; n <= 40; ++n) check_cover(n);

    // hand-made: 1 -> 3 (range [1,1] -> 3, 12), then 3 -> [2,2] (16): 0 28 12
    check_paths(3, {{1, 3, 2, 3, 0, 17}, {1, 3, 2, 2, 0, 16}, {1, 2, 2, 3, 0, 3}, {2, 1, 1, 3, 0, 12}, {0, 3, 3, 0, 0, 17}}, 1,
                false);
    check_paths(1, {}, 1, false);
    check_paths(5, {{3, 1, 2, 4, 5, 7}, {3, 4, 5, 1, 1, 2}}, 1, false);  // range-range both ways
    {  // worked example of the topic page (n = 4, S = 4): 1 -> 2..4 (5), 1 -> 3 (1), 3..4 -> 2 (1); covers and distances
        SegmentTreeGraph g(4);
        vector<int> c;
        g.cover(2, 4, [&](int k) { c.push_back(k); });
        assert((c == vector<int>{5, 3}));
        c.clear();
        g.cover(3, 4, [&](int k) { c.push_back(k); });
        assert((c == vector<int>{3}) && g.in_id(3) == 11 && g.node_count() == 12);
        g.add_vertex_to_range(1, 2, 4, 5);
        g.add_edge(1, 3, 1);
        g.add_range_to_vertex(3, 4, 2, 1);
        vector<long long> d = g.dijkstra_from(1);
        assert(d[g.leaf(1)] == 0 && d[g.leaf(2)] == 2 && d[g.leaf(3)] == 1 && d[g.leaf(4)] == 5);
        assert(d[g.in_id(1)] == 0 && d[g.in_id(2)] == 0 && d[3] == 5);  // inner nodes: scaffolding, not answers
    }
    for (int t = 0; t < 3000; ++t) {
        int n = rnd(1, 12);
        bool zero_one = t % 2 == 1;
        vector<RangeEdge> es;
        int m = rnd(0, 10);
        for (int i = 0; i < m; ++i) {
            RangeEdge e{rnd(0, 3), 0, 0, 0, 0, zero_one ? rnd(0, 1) : rnd(0, 20)};
            int a = rnd(1, n), b = rnd(1, n), c = rnd(1, n), d = rnd(1, n);
            if (e.type == 0) e.a = a, e.b = b;
            else if (e.type == 1) e.a = a, e.b = min(b, c), e.c = max(b, c);
            else if (e.type == 2) e.a = min(b, c), e.b = max(b, c), e.c = a;
            else e.a = min(a, b), e.b = max(a, b), e.c = min(c, d), e.d = max(c, d);
            es.push_back(e);
        }
        check_paths(n, es, rnd(1, n), zero_one);
    }

    // the four samples of the official statement (index 0 unused)
    check_passport(4, {0, 1, 2, 2, 4}, {0, 3, 4, 3, 4}, {2, -1, -1, -1});  // sample 1 asks only X = 1
    assert(passport(4, {0, 1, 2, 2, 4}, {0, 3, 4, 3, 4})[1] == 2);
    assert(passport(5, {0, 1, 2, 2, 3, 1}, {0, 5, 4, 3, 5, 5})[3] == 4);   // sample 2
    check_passport(5, {0, 1, 2, 1, 3, 5}, {0, 1, 3, 5, 4, 5}, {-1, 2, 1, 2, -1});  // sample 3
    check_passport(4, {0, 1, 1, 3, 3}, {0, 2, 2, 4, 4}, {-1, -1, -1, -1});         // sample 4
    // without the "- 1" the junction passport is counted twice: sample 3, X = 3 would print 2, not 1
    assert(passport_double_count(5, {0, 1, 2, 1, 3, 5}, {0, 1, 3, 5, 4, 5}, 3) == 2);
    // the greedy counterexample of the review has n = 7, X = 5; random tests cover that size and more
    for (int t = 0; t < 3000; ++t) {
        int n = rnd(2, 9);
        vector<int> L(n + 1), R(n + 1);
        for (int i = 1; i <= n; ++i) L[i] = rnd(1, i), R[i] = rnd(i, n);
        if (t % 3 == 0)  // mostly short ranges: long chains and many -1
            for (int i = 1; i <= n; ++i) L[i] = max(1, i - rnd(0, 1)), R[i] = min(n, i + rnd(0, 1));
        check_passport(n, L, R);
    }
    return 0;
}
