// Stress test: MinCostFlow against a brute force that tries every integral flow (each edge 0..cap, caps <= 2,
// at most 7 edges): for a random need, the cheapest flow of value exactly need (or "impossible" = the maximum value
// is below need, and then the template must return the maximum value with its cheapest cost); also min-cost max-flow
// (need = huge). Random small directed networks with costs 0..9, parallel and antiparallel edges, random s != t.
// Also: the page's worked example (2 units, cost 8) and the per-edge flows read through add_edge's index.
#define main template_demo_main
#include "min-cost-flow.cpp"
#undef main

#include <array>
#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(2028);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    {  // worked example
        MinCostFlow f(5);
        int a = f.add_edge(1, 2, 1, 1);
        f.add_edge(1, 3, 1, 3);
        int c = f.add_edge(2, 3, 1, 1);
        f.add_edge(2, 4, 1, 3);
        f.add_edge(3, 4, 1, 1);
        auto [flow, cost] = f.min_cost_flow(1, 4, 2);
        assert(flow == 2 && cost == 8);
        auto used = [&](int u, int idx) { auto &e = f.g[u][idx]; return f.g[e.to][e.rev].cap; };
        assert(used(1, a) == 1 && used(2, c) == 0);  // 2 -> 3 was used and then cancelled
    }

    for (int it = 0; it < 3000; ++it) {
        int n = (int)rnd(2, 5), m = (int)rnd(1, 7);
        int s = (int)rnd(1, n), t = (int)rnd(1, n - 1);
        if (t >= s) ++t;
        vector<array<long long, 4>> es;  // u, v, cap, cost
        for (int e = 0; e < m; ++e) es.push_back({rnd(1, n), rnd(1, n), rnd(0, 2), rnd(0, 9)});
        // brute force: best[value] = cheapest cost of a flow with that value
        vector<long long> best(2 * m + 1, -1);
        vector<long long> f(m, 0);
        while (true) {
            vector<long long> bal(n + 1, 0);
            long long cost = 0;
            for (int e = 0; e < m; ++e) bal[es[e][0]] -= f[e], bal[es[e][1]] += f[e], cost += f[e] * es[e][3];
            bool ok = true;
            for (int v = 1; v <= n; ++v)
                if (v != s && v != t && bal[v] != 0) ok = false;
            if (ok && bal[t] >= 0) {
                long long val = bal[t];
                if (best[val] < 0 || cost < best[val]) best[val] = cost;
            }
            int e = 0;
            while (e < m && f[e] == es[e][2]) f[e++] = 0;
            if (e == m) break;
            ++f[e];
        }
        long long maxval = 0;
        for (long long v = 0; v <= 2 * m; ++v)
            if (best[v] >= 0) maxval = v;
        long long need = it % 4 == 0 ? (long long)1e9 : rnd(0, maxval + 1);
        MinCostFlow g(n + 1);
        for (auto [u, v, cap, cost] : es) g.add_edge((int)u, (int)v, cap, cost);
        auto [flow, cost] = g.min_cost_flow(s, t, need);
        long long want_flow = min(need, maxval);
        assert(flow == want_flow);
        assert(cost == best[want_flow]);
    }
    return 0;
}
