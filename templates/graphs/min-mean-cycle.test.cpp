// Stress test: min_mean_cycle() vs brute force over all simple cycles on small directed graphs (n <= 6, self-loops and
// parallel edges included), with exact rational comparison. For every answer it checks that cycle_edges is a closed,
// simple cycle whose mean is exactly num / den. On larger graphs (n <= 40, and one n = 600 case) it checks optimality
// without the brute force: with weights den * w - num no cycle may be negative (Bellman-Ford from all zeros).
#define main template_demo_main
#include "min-mean-cycle.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>

struct Frac {
    long long num, den;  // den > 0
};

static bool less_than(Frac a, Frac b) { return (__int128)a.num * b.den < (__int128)b.num * a.den; }

// every simple cycle is found once from its smallest vertex; parallel edges give different cycles
static bool brute(int n, const vector<Edge> &e, Frac &best) {
    bool any = false;
    vector<bool> on(n + 1, false);
    function<void(int, int, long long, long long)> dfs = [&](int start, int u, long long sum, long long len) {
        for (const Edge &x : e) {
            if (x.from != u || x.to < start) continue;
            if (x.to == start) {
                Frac f{sum + x.weight, len + 1};
                if (!any || less_than(f, best)) best = f, any = true;
            } else if (!on[x.to]) {
                on[x.to] = true;
                dfs(start, x.to, sum + x.weight, len + 1);
                on[x.to] = false;
            }
        }
    };
    for (int s = 1; s <= n; ++s) {
        on[s] = true;
        dfs(s, s, 0, 0);
        on[s] = false;
    }
    return any;
}

static void check_cycle(int n, const vector<Edge> &e, const MeanCycleResult &r) {
    assert(r.den > 0 && gcd(r.num < 0 ? -r.num : r.num, r.den) == 1);
    int k = r.cycle_edges.size();
    assert(k >= 1 && k <= n);
    vector<bool> used(n + 1, false);
    long long sum = 0;
    for (int i = 0; i < k; ++i) {
        const Edge &a = e[r.cycle_edges[i]], &b = e[r.cycle_edges[(i + 1) % k]];
        assert(a.to == b.from);
        assert(!used[a.from]);  // simple
        used[a.from] = true;
        sum += a.weight;
    }
    assert((__int128)sum * r.den == (__int128)r.num * k);  // its mean is exactly num / den
}

// no cycle with mean < num / den  <=>  no negative cycle for weights den * w - num
static void check_optimal(int n, const vector<Edge> &e, const MeanCycleResult &r) {
    vector<long long> dist(n + 1, 0);
    for (int round = 0; round <= n; ++round) {
        bool changed = false;
        for (const Edge &x : e) {
            long long w = x.weight * r.den - r.num;
            if (dist[x.from] + w < dist[x.to]) dist[x.to] = dist[x.from] + w, changed = true;
        }
        if (!changed) return;
        assert(round < n);  // still improving after n rounds: a cycle beats num / den
    }
}

static bool has_cycle_dfs(int n, const vector<Edge> &e) {
    vector<int> color(n + 1, 0);
    function<bool(int)> dfs = [&](int u) {
        color[u] = 1;
        for (const Edge &x : e)
            if (x.from == u) {
                if (color[x.to] == 1) return true;
                if (color[x.to] == 0 && dfs(x.to)) return true;
            }
        color[u] = 2;
        return false;
    };
    for (int v = 1; v <= n; ++v)
        if (color[v] == 0 && dfs(v)) return true;
    return false;
}

static void check(int n, const vector<Edge> &e) {
    MeanCycleResult r = min_mean_cycle(n, e);
    Frac best{0, 1};
    bool any = brute(n, e, best);
    assert(r.has_cycle == any);
    if (!any) return;
    assert((__int128)r.num * best.den == (__int128)best.num * r.den);
    check_cycle(n, e, r);
}

int main() {
    check(1, {});                                                                   // one vertex, no edge
    check(1, {{1, 1, -7}});                                                         // self-loop is a cycle of length 1
    check(3, {{1, 2, 5}, {2, 3, -9}});                                              // acyclic, negative edge
    check(2, {{1, 2, 2}, {2, 1, 3}});                                               // UVa 11090 sample 2: 5/2
    check(4, {{1, 2, 5}, {2, 3, 5}, {3, 1, 5}, {2, 4, 3}, {4, 1, 3}});              // Luogu P3199 sample 1: 11/3
    check(4, {{1, 2, 1}, {2, 3, 4}, {3, 1, 1}, {2, 4, 2}, {4, 2, 1}, {3, 4, 0}});  // worked example on the page: 3/2
    check(3, {{1, 2, 0}, {2, 1, 0}, {2, 3, -1}, {3, 2, 1}});                       // two cycles with the same mean 0
    check(5, {{1, 2, 1}, {2, 3, 1}, {3, 4, 1}, {4, 5, 1}, {5, 1, -4}, {3, 3, 1}});  // long cycle mean 0 beats loop 1
    check(4, {{1, 2, 1000000000}, {2, 1, -1000000000}, {3, 4, -1000000000}, {4, 3, -999999999}});
    // means 10^9 - 1/3 and 10^9 - 1/2: a float comparison cannot tell them apart
    check(5, {{1, 2, 1000000000}, {2, 3, 1000000000}, {3, 1, 999999999}, {4, 5, 1000000000}, {5, 4, 999999999}});
    {  // the demo input of the page's worked example
        MeanCycleResult r = min_mean_cycle(4, {{1, 2, 1}, {2, 3, 4}, {3, 1, 1}, {2, 4, 2}, {4, 2, 1}, {3, 4, 0}});
        assert(r.num == 3 && r.den == 2 && r.cycle_edges.size() == 2);
    }
    mt19937_64 rng(20261204);
    for (int t = 0; t < 6000; ++t) {
        int n = 1 + rng() % 6;
        int m = rng() % 12;
        long long maxw = t % 3 == 0 ? 1000000000 : (t % 3 == 1 ? 5 : 1);
        vector<Edge> e;
        for (int i = 0; i < m; ++i) {
            long long w = (long long)(rng() % (2 * maxw + 1)) - maxw;
            e.push_back({1 + (int)(rng() % n), 1 + (int)(rng() % n), w});
        }
        check(n, e);
    }
    for (int t = 0; t < 300; ++t) {  // larger graphs: exact optimality via the parametric test
        int n = 2 + rng() % 39;
        int m = rng() % (3 * n);
        long long maxw = t % 2 ? 1000 : 1000000000;
        vector<Edge> e;
        for (int i = 0; i < m; ++i)
            e.push_back({1 + (int)(rng() % n), 1 + (int)(rng() % n), (long long)(rng() % (2 * maxw + 1)) - maxw});
        MeanCycleResult r = min_mean_cycle(n, e);
        assert(r.has_cycle == has_cycle_dfs(n, e));
        if (!r.has_cycle) continue;
        check_cycle(n, e, r);
        check_optimal(n, e, r);
    }
    {  // one bigger graph: the only cycle with mean below 1000 is the 600-edge ring; every other edge costs more than 1000
        int n = 600;
        vector<Edge> e;
        for (int v = 1; v <= n; ++v) e.push_back({v, v % n + 1, 1000});
        e[n - 1].weight = 999;  // the Hamiltonian cycle has mean 999.998...
        for (int i = 0; i < 2000; ++i)
            e.push_back({1 + (int)(rng() % n), 1 + (int)(rng() % n), 1001 + (long long)(rng() % 1000)});
        MeanCycleResult r = min_mean_cycle(n, e);
        assert(r.has_cycle && r.num == 599999 && r.den == 600 && (int)r.cycle_edges.size() == n);
        check_cycle(n, e, r);
        check_optimal(n, e, r);
    }
    return 0;
}
