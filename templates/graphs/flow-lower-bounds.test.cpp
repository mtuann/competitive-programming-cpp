// Stress test for flow-lower-bounds.cpp: feasible(), max_flow(s, t) and min_flow(s, t) against a brute force that
// tries every integral assignment lo <= f <= hi on graphs with up to 5 vertices and 6 edges (self-loops and parallel
// edges included). After a success, flow(id) must lie in [lo, hi] and conserve at every vertex (except s and t,
// whose net outflow must equal the reported value). Also: the worked example, the infeasible first sample, and a
// 30000-edge chain (no recursion trouble, long long amounts).
#define main template_demo_main
#include "flow-lower-bounds.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

struct E {
    int u, v;
    long long l, h;
};

// mode 0: circulation exists?  mode 1: max s-t value  mode 2: min s-t value (nullopt = none)
optional<long long> brute(int n, const vector<E> &es, int mode, int s, int t) {
    int m = static_cast<int>(es.size());
    vector<long long> f(m);
    optional<long long> best;
    auto rec = [&](auto &&self, int k) -> void {
        if (k == m) {
            vector<long long> net(n + 1, 0);  // outflow - inflow
            for (int i = 0; i < m; ++i) net[es[i].u] += f[i], net[es[i].v] -= f[i];
            for (int v = 1; v <= n; ++v)
                if (net[v] != 0 && (mode == 0 || (v != s && v != t))) return;
            long long val = mode == 0 ? 0 : net[s];
            if (!best || (mode == 1 ? val > *best : val < *best)) best = val;
            return;
        }
        for (f[k] = es[k].l; f[k] <= es[k].h; ++f[k]) self(self, k + 1);
    };
    rec(rec, 0);
    return best;
}

void check_flows(int n, const vector<E> &es, LowerBoundFlow &lb, int mode, int s, int t, long long val) {
    vector<long long> net(n + 1, 0);
    for (int i = 0; i < static_cast<int>(es.size()); ++i) {
        long long f = lb.flow(i);
        assert(es[i].l <= f && f <= es[i].h);
        net[es[i].u] += f, net[es[i].v] -= f;
    }
    for (int v = 1; v <= n; ++v)
        if (mode == 0 || (v != s && v != t)) assert(net[v] == 0);
    if (mode != 0) assert(net[s] == val && net[t] == -val);
}

int main() {
    mt19937_64 rng(20261203);
    auto rnd = [&](long long a, long long b) { return a + static_cast<long long>(rng() % static_cast<unsigned long long>(b - a + 1)); };
    int counts[3][2] = {};
    for (int it = 0; it < 6000; ++it) {
        int n = static_cast<int>(rnd(2, 5)), m = static_cast<int>(rnd(0, 6)), mode = it % 3;
        vector<E> es;
        for (int i = 0; i < m; ++i) {
            int u = static_cast<int>(rnd(1, n)), v = static_cast<int>(rnd(1, n));
            if (u == v && rnd(0, 3)) v = u % n + 1;
            long long l = rnd(0, 2), h = l + rnd(0, 2);
            es.push_back({u, v, l, h});
        }
        int s = static_cast<int>(rnd(1, n)), t = static_cast<int>(rnd(1, n - 1));
        if (t >= s) ++t;
        LowerBoundFlow lb(n);
        for (auto &e : es) lb.add_edge(e.u, e.v, e.l, e.h);
        optional<long long> got;
        if (mode == 0) got = lb.feasible() ? optional<long long>(0) : nullopt;
        if (mode == 1) got = lb.max_flow(s, t);
        if (mode == 2) got = lb.min_flow(s, t);
        optional<long long> want = brute(n, es, mode, s, t);
        if (got.has_value() != want.has_value() || (got && *got != *want)) {
            fprintf(stderr, "mismatch mode %d n %d s %d t %d: got %lld want %lld\n", mode, n, s, t, got ? *got : -999, want ? *want : -999);
            for (auto &e : es) fprintf(stderr, "  %d %d %lld %lld\n", e.u, e.v, e.l, e.h);
            return 1;
        }
        if (got) check_flows(n, es, lb, mode, s, t, *got);
        ++counts[mode][got.has_value()];
    }
    for (int k = 0; k < 3; ++k) assert(counts[k][0] > 100 && counts[k][1] > 100);  // both answers occur often

    // worked example (Reactor Cooling sample 2) and sample 1 (capacities 2: infeasible)
    for (long long cap : {3LL, 2LL}) {
        LowerBoundFlow lb(4);
        int eu[] = {1, 2, 3, 4, 1, 4}, ev[] = {2, 3, 4, 1, 3, 2};
        for (int i = 0; i < 6; ++i) lb.add_edge(eu[i], ev[i], 1, cap);
        bool ok = lb.feasible();
        assert(ok == (cap == 3));
        if (ok) {
            long long want[] = {1, 2, 3, 2, 1, 1};
            for (int i = 0; i < 6; ++i) assert(lb.flow(i) == want[i]);
        }
    }
    // LOJ 116 sample: max flow 43
    {
        int raw[15][4] = {{9, 1, 17, 18}, {9, 2, 12, 13}, {9, 3, 11, 12}, {1, 5, 3, 4}, {1, 6, 6, 7}, {1, 7, 7, 8}, {2, 5, 9, 10}, {2, 6, 2, 3},
                          {2, 7, 0, 1}, {3, 5, 3, 4}, {3, 6, 1, 2}, {3, 7, 6, 7}, {5, 10, 16, 17}, {6, 10, 10, 11}, {7, 10, 14, 15}};
        LowerBoundFlow lb(10);
        for (auto &r : raw) lb.add_edge(r[0], r[1], r[2], r[3]);
        assert(lb.max_flow(9, 10) == 43LL);
    }
    // a long chain 1 -> 2 -> ... -> n with big bounds: min flow = max lower bound, max flow = min upper bound
    // (the DFS of Dinic recurses along the path: 30000 levels stay well inside the stack, even with sanitizers)
    for (int feasible_chain = 0; feasible_chain < 2; ++feasible_chain) {
        int n = 30000;
        const long long X = 500000000000LL;
        LowerBoundFlow a(n), b(n);
        long long mxl = 0, mnh = LowerBoundFlow::INF;
        for (int v = 1; v < n; ++v) {
            long long l = rnd(0, X), h = X + rnd(0, X);
            if (!feasible_chain && v == n / 2) l = 2 * X + 1;  // one edge forces more than another allows
            a.add_edge(v, v + 1, l, h), b.add_edge(v, v + 1, l, h);
            mxl = max(mxl, l), mnh = min(mnh, h);
        }
        optional<long long> mx = a.max_flow(1, n), mn = b.min_flow(1, n);
        if (mxl <= mnh) assert(mx == mnh && mn == mxl);
        else assert(!mx && !mn);
    }
    puts("flow-lower-bounds: all tests passed");
    return 0;
}
