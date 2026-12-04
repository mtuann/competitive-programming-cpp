// Stress test: directed_mst (Chu-Liu / Edmonds, O(V E)) against an exhaustive search over every choice of one
// entering edge per non-root vertex, on random small digraphs with self-loops, parallel edges, negative weights,
// unreachable vertices and any root; the three Luogu P4716 samples; the page's worked example.
#define main template_demo_main
#include "directed-mst-chu-liu.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// Every vertex but r picks one entering edge (self-loops excluded); keep the choices whose parent links all lead to r.
optional<long long> brute(int n, int r, const vector<DEdge>& edges) {
    vector<vector<int>> into(n + 1);
    for (int i = 0; i < (int)edges.size(); ++i)
        if (edges[i].u != edges[i].v) into[edges[i].v].push_back(i);
    for (int v = 1; v <= n; ++v)
        if (v != r && into[v].empty()) return nullopt;
    optional<long long> best;
    vector<int> pick(n + 1, 0);
    while (true) {
        long long sum = 0;
        bool ok = true;
        for (int v = 1; v <= n && ok; ++v) {
            if (v == r) continue;
            sum += edges[into[v][pick[v]]].w;
            int x = v, steps = 0;  // climb the parents: must reach r within n steps
            while (x != r && steps <= n) x = edges[into[x][pick[x]]].u, ++steps;
            ok = x == r;
        }
        if (ok && (!best || sum < *best)) best = sum;
        int v = 1;  // next combination
        while (v <= n && (v == r || ++pick[v] == (int)into[v].size())) {
            if (v != r) pick[v] = 0;
            ++v;
        }
        if (v > n) break;
    }
    return best;
}

int main() {
    // Luogu P4716 samples: one graph, roots 1, 3, 2.
    vector<DEdge> s = {{1, 2, 3}, {1, 3, 1}, {4, 1, 2}, {4, 2, 2}, {3, 2, 1}, {3, 4, 1}};
    assert(directed_mst(4, 1, s) == optional<long long>(3));
    assert(directed_mst(4, 3, s) == optional<long long>(4));
    assert(!directed_mst(4, 2, s));
    // The page's worked example (root 1): two cycles in round 1, one in round 2, answer 17.
    vector<DEdge> ex = {{1, 2, 8}, {1, 3, 9}, {2, 3, 2}, {3, 4, 1}, {4, 2, 3},
                        {4, 5, 4}, {5, 6, 2}, {6, 5, 1}, {2, 6, 7}, {6, 3, 3}};
    assert(directed_mst(6, 1, ex) == optional<long long>(17) && brute(6, 1, ex) == optional<long long>(17));
    // The page's counterexample: growing from the root like Prim takes 1->2 (2) then 1->3 (10) = 12; optimum 11.
    assert(directed_mst(3, 1, {{1, 2, 2}, {1, 3, 10}, {3, 2, 1}}) == optional<long long>(11));
    // n = 1, no edges; a lone self-loop; a vertex with only a self-loop is unreachable.
    assert(directed_mst(1, 1, {}) == optional<long long>(0));
    assert(directed_mst(1, 1, {{1, 1, 5}}) == optional<long long>(0));
    assert(!directed_mst(2, 1, {{2, 2, 1}}));

    int tests = 0, unreachable = 0;
    for (int it = 0; it < 6000; ++it) {
        int n = (int)rnd(1, 6), r = (int)rnd(1, n);
        int m = (int)rnd(0, 11);
        long long lo = it % 3 == 0 ? -20 : 0, hi = it % 5 == 0 ? 2 : 30;
        vector<DEdge> edges;
        for (int i = 0; i < m; ++i) edges.push_back({(int)rnd(1, n), (int)rnd(1, n), rnd(lo, hi)});
        if (it % 4 == 0)  // a chain from the root keeps most of these reachable
            for (int v = 1; v <= n; ++v)
                if (v != r) edges.push_back({(int)rnd(1, n), v, rnd(lo, hi) + 40});
        optional<long long> got = directed_mst(n, r, edges), want = brute(n, r, edges);
        if (got != want) {
            fprintf(stderr, "mismatch n=%d r=%d m=%zu got=%lld want=%lld\n", n, r, edges.size(), got ? *got : -1LL,
                    want ? *want : -1LL);
            for (auto& e : edges) fprintf(stderr, "%d %d %lld\n", e.u, e.v, e.w);
            return 1;
        }
        ++tests, unreachable += !want;
    }
    assert(unreachable > 300 && unreachable < 5700);
    printf("directed_mst (Chu-Liu): %d random digraphs OK (%d unreachable)\n", tests, unreachable);
}
