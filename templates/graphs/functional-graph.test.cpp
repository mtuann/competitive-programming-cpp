// Stress test: Jumps::kth, floyd_cycle, brent_cycle and rho_shape against a plain walk on random functional
// graphs (random successors, permutations, long tails into self-loops), plus the call bounds the page states.
#define main template_demo_main
#include "functional-graph.cpp"
#undef main

#include <cassert>
#include <random>

// Walk from x0 until a vertex repeats: first[v] = step at which v was first seen.
static pair<long long, long long> naive_rho(const vector<int> &next, int x0) {
    vector<long long> first(next.size(), -1);
    long long step = 0;
    int v = x0;
    while (first[v] < 0) first[v] = step++, v = next[v];
    return {first[v], step - first[v]};  // tail = first time of the repeated vertex, cycle = the gap
}

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    for (int round = 0; round < 3000; ++round) {
        int n = (int)rnd(1, 30);
        vector<int> next(n);
        int shape = round % 3;
        for (int v = 0; v < n; ++v) next[v] = (int)rnd(0, n - 1);
        if (shape == 1) {  // a permutation: every vertex on a cycle
            for (int v = 0; v < n; ++v) next[v] = v;
            for (int v = n - 1; v > 0; --v) swap(next[v], next[rnd(0, v)]);
        } else if (shape == 2) {  // a path into a self-loop: the longest tail
            for (int v = 0; v < n; ++v) next[v] = v + 1 < n ? v + 1 : v;
        }

        // k-th successor vs walking k steps (k up to 200), and huge k vs the cycle formula.
        Jumps jumps(next, 1000000000000000000LL);
        for (int t = 0; t < 20; ++t) {
            int x = (int)rnd(0, n - 1);
            long long k = rnd(0, 200);
            int w = x;
            for (long long i = 0; i < k; ++i) w = next[w];
            assert(jumps.kth(x, k) == w);
            long long big = rnd(0, 1000000000000000000LL);
            auto [mu, lambda] = naive_rho(next, x);
            long long steps = big < mu ? big : mu + (big - mu) % lambda;
            w = x;
            for (long long i = 0; i < steps; ++i) w = next[w];
            assert(jumps.kth(x, big) == w);
        }

        // Floyd and Brent vs the naive walk, with call counts.
        for (int x0 = 0; x0 < n; ++x0) {
            auto truth = naive_rho(next, x0);
            long long calls = 0;
            auto f = [&](int v) { ++calls; return next[v]; };
            assert(floyd_cycle(x0, f) == truth);
            long long mu = truth.first, lambda = truth.second;
            // phase 1 runs i rounds (3 calls each, plus 3 to start) with i = the first multiple of lambda >= max(mu, 1)
            long long i = max(mu, 1LL);
            i = (i + lambda - 1) / lambda * lambda;
            assert(calls == 3 * i + 2 * mu + lambda);
            calls = 0;
            assert(brent_cycle(x0, f) == truth);
            long long p = 1;
            while (p < lambda || p - 1 < mu) p *= 2;  // Brent stops in the window of length p
            assert(calls <= 2 * p + lambda + 2 * mu + 1);
        }

        // rho_shape vs the naive walk from every vertex.
        Rho r = rho_shape(next);
        for (int v = 0; v < n; ++v) {
            auto [mu, lambda] = naive_rho(next, v);
            assert(r.tail[v] == mu && r.cyc[v] == lambda);
            int e = v;
            for (long long s = 0; s < mu; ++s) e = next[e];
            assert(r.entry[v] == e);
        }
    }

    // Levels: max_k = 1e9 needs 30 levels (2^29 < 1e9 < 2^30), 1e18 needs 60.
    assert(Jumps(vector<int>{0}, 1000000000LL).up.size() == 30);
    assert(Jumps(vector<int>{0}, 1000000000000000000LL).up.size() == 60);
    assert(Jumps(vector<int>{0}, 1).up.size() == 1);

    // A path of 2e5 vertices into a self-loop: rho_shape must not recurse.
    int n = 200000;
    vector<int> path(n);
    for (int v = 0; v < n; ++v) path[v] = v + 1 < n ? v + 1 : v;
    Rho r = rho_shape(path);
    assert(r.tail[0] == n - 1 && r.cyc[0] == 1 && r.entry[0] == n - 1);
    cout << "functional-graph: all tests passed\n";
    return 0;
}
