// Tests for simulated-annealing.cpp: the acceptance rule, the temperature schedule, the budgets, reproducibility, and
// end-to-end runs on two small problems whose optimum a brute force knows.
#define main template_demo_main
#include "simulated-annealing.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <vector>

// Max-cut on a small weighted graph: flip one vertex; the delta is O(deg) (here O(n) with a matrix).
struct Graph {
    int n;
    std::vector<std::vector<int>> w;
};
long long cut_value(const Graph& g, int mask) {
    long long v = 0;
    for (int i = 0; i < g.n; ++i)
        for (int j = i + 1; j < g.n; ++j)
            if (((mask >> i) ^ (mask >> j)) & 1) v += g.w[i][j];
    return v;
}
long long brute_max_cut(const Graph& g) {
    long long best = 0;
    for (int m = 0; m < (1 << g.n); ++m) best = std::max(best, cut_value(g, m));
    return best;
}
long long anneal_max_cut(const Graph& g, std::uint64_t seed, long long iters, double t0, double t1) {
    Annealer sa(t0, t1, 0, iters, seed);
    int mask = 0;
    long long cur = 0, best = 0;
    while (sa.step()) {
        int v = sa.randint(0, g.n - 1);
        long long delta = 0;  // edges at v that are cut now become uncut, and the reverse
        for (int u = 0; u < g.n; ++u)
            if (u != v) delta += (((mask >> u) ^ (mask >> v)) & 1) ? -g.w[u][v] : g.w[u][v];
        if (sa.accept((double)delta)) {
            mask ^= 1 << v, cur += delta;
            assert(cur == cut_value(g, mask));  // the delta must match a full recomputation
            best = std::max(best, cur);
        }
    }
    return best;
}

int main() {
    // 1. Acceptance: never reject a move that does not lower the score; accept a worse one with exp(delta / T).
    {
        Annealer sa(10, 10, 0, 1000000, 3);
        sa.step();
        assert(sa.temp == 10);
        for (int k = 0; k < 1000; ++k) assert(sa.accept(0) && sa.accept(5) && sa.accept(1e9));
        int hits = 0;
        const int N = 400000;
        for (int k = 0; k < N; ++k) hits += sa.accept(-10 * std::log(2.0));  // probability 1/2
        assert(std::fabs((double)hits / N - 0.5) < 0.005);
        hits = 0;
        for (int k = 0; k < N; ++k) hits += sa.accept(-30);  // probability e^-3 = 0.0498
        assert(std::fabs((double)hits / N - std::exp(-3.0)) < 0.002);
        for (int k = 0; k < 1000; ++k) assert(!sa.accept(-1e6));
    }
    // 2. Schedule: T starts at t0, never increases, and ends near t1 (geometric in the progress).
    {
        Annealer sa(2000, 600, 0, 100000, 1);
        double prev = 1e18;
        long long steps = 0;
        while (sa.step()) {
            assert(sa.temp <= prev && sa.temp >= 600 && sa.temp <= 2000);
            if (steps == 0) assert(sa.temp == 2000);
            if (steps == 50048) assert(std::fabs(sa.temp - 2000 * std::pow(0.3, 50048.0 / 100000)) < 1e-6);
            prev = sa.temp, ++steps;
        }
        // 3. The iteration budget is exact.
        assert(steps == 100000 && sa.iters == 100000);
        assert(prev < 600 * 1.003);
    }
    // 4. The time budget stops the loop on time (the clock is read every 128 steps).
    {
        Annealer sa(1, 1, 0.05, 0, 1);
        long long n = 0;
        while (sa.step()) ++n;
        double e = sa.elapsed();
        assert(n > 0 && e >= 0.05 && e < 0.5);
    }
    // 5. Reproducible: the same seed and iteration budget give the same run; another seed gives another run.
    {
        auto trace = [](std::uint64_t seed) {
            Annealer sa(5, 1, 0, 5000, seed);
            std::vector<int> v;
            while (sa.step()) v.push_back(sa.randint(0, 1000) + 2000 * sa.accept(-3));
            return v;
        };
        assert(trace(42) == trace(42));
        assert(trace(42) != trace(43));
        Annealer a(1, 1, 0, 10, 9);
        for (int k = 0; k < 100000; ++k) {
            int x = a.randint(-3, 4);
            double u = a.uniform();
            assert(x >= -3 && x <= 4 && u >= 0 && u < 1);
        }
    }
    // 6. End to end: max-cut on 300 random graphs with n <= 12 (exhaustive optimum), deterministic budget.
    {
        std::mt19937_64 rng(2026);
        int solved = 0, total = 300;
        for (int tc = 0; tc < total; ++tc) {
            Graph g;
            g.n = 2 + (int)(rng() % 11);
            g.w.assign(g.n, std::vector<int>(g.n, 0));
            for (int i = 0; i < g.n; ++i)
                for (int j = i + 1; j < g.n; ++j) g.w[i][j] = g.w[j][i] = (int)(rng() % 3 == 0 ? 0 : rng() % 10);
            long long opt = brute_max_cut(g), got = anneal_max_cut(g, tc + 1, 20000, 20, 0.5);
            assert(got <= opt);
            solved += got == opt;
        }
        std::printf("max-cut: optimum reached on %d of %d graphs\n", solved, total);
        assert(solved == total);
    }
    // 7. The demo: the bumpy function's global maximum (x = 1919) from x = 0, where pure hill climbing stops at x = 64.
    {
        Annealer sa(1000, 1, 0, 200000, 7);
        int x = 0, best = 0;
        double cur = bumpy(0), best_score = cur;
        while (sa.step()) {
            int y = x + sa.randint(-20, 20);
            if (y < 0 || y > 2000) continue;
            double delta = bumpy(y) - cur;
            if (sa.accept(delta)) {
                x = y, cur += delta;
                if (cur > best_score) best_score = cur, best = x;
            }
        }
        assert(best == 1919);
        int h = 0;  // hill climbing: move to the best point within 20 while it improves
        for (bool moved = true; moved;) {
            moved = false;
            for (int y = std::max(0, h - 20); y <= std::min(2000, h + 20); ++y)
                if (bumpy(y) > bumpy(h)) h = y, moved = true;
        }
        assert(h == 64);
    }
    std::printf("simulated-annealing: all tests passed\n");
}
