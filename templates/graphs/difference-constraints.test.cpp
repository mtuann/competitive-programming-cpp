// Stress test: DifferenceConstraints vs brute force over every integer assignment in the box [-n*C, 0]^n on small
// systems (n <= 4, |c| <= C = 3, all three kinds of conditions, self-loops and repeats included). If the system has a
// solution, d(q, i) lies in that box, so the box decides feasibility. For a feasible system it checks that solve()'s x
// satisfies every condition and is componentwise >= every solution in the box (the largest with x <= 0); for every pair
// s, t that max_gap(s, t) bounds every box solution and is reached by the solution min(d(s, i), x_i + K) of the proof,
// or, when it says INF, that shifting the vertices s does not reach gives a gap larger than any finite answer.
// Then the numbers printed on the topic page (Layout sample, the infeasible kit case, Check Yourself, P5960 sample).
#define main template_demo_main
#include "difference-constraints.cpp"
#undef main

#include <cassert>
#include <random>
#include <tuple>

static mt19937_64 rng(20261205);
static int rnd(int a, int b) { return a + static_cast<int>(rng() % (b - a + 1)); }

static bool satisfies(const DifferenceConstraints &dc, const vector<long long> &y) {
    for (const auto &e : dc.edges)
        if (y[e.to] - y[e.from] > e.w) return false;
    return true;
}

static void check_random(int n, int m) {
    const int C = 3, B = n * C;
    DifferenceConstraints dc(n);
    for (int i = 0; i < m; ++i) {
        int u = rnd(1, n), v = rnd(1, n), c = rnd(-C, C), kind = rnd(0, 2);
        if (kind == 0) dc.add_le(u, v, c);
        else if (kind == 1) dc.add_ge(u, v, c);
        else dc.add_eq(u, v, c);
    }
    vector<vector<long long>> sols;
    vector<long long> y(n + 1, 0);
    // enumerate y_1..y_n in [-B, 0]
    vector<int> idx(n + 1, 0);
    while (true) {
        for (int i = 1; i <= n; ++i) y[i] = -idx[i];
        if (satisfies(dc, y)) sols.push_back(y);
        int i = 1;
        while (i <= n && idx[i] == B) idx[i++] = 0;
        if (i > n) break;
        ++idx[i];
    }
    bool ok = dc.solve();
    assert(ok == !sols.empty());
    if (!ok) return;
    assert(satisfies(dc, dc.x));
    for (int i = 1; i <= n; ++i) assert(dc.x[i] <= 0);
    for (const auto &s : sols)
        for (int i = 1; i <= n; ++i) assert(s[i] <= dc.x[i]);

    const long long K = 1000000;
    for (int s = 1; s <= n; ++s) {
        vector<long long> d(n + 1);
        for (int i = 1; i <= n; ++i) d[i] = dc.max_gap(s, i);
        assert(d[s] == 0);
        for (int t = 1; t <= n; ++t) {
            if (d[t] < INF) {
                for (const auto &sol : sols) assert(sol[t] - sol[s] <= d[t]);
                vector<long long> w(n + 1);
                for (int i = 1; i <= n; ++i) w[i] = min(d[i], dc.x[i] + K);
                assert(satisfies(dc, w));
                assert(w[t] - w[s] == d[t]);
            } else {
                vector<long long> w(n + 1);
                for (int i = 1; i <= n; ++i) w[i] = dc.x[i] + (d[i] < INF ? 0 : K);
                assert(satisfies(dc, w));
                assert(w[t] - w[s] > n * C);
            }
        }
    }
}

int main() {
    for (int it = 0; it < 1500; ++it) check_random(rnd(1, 4), rnd(0, 6));
    for (int it = 0; it < 300; ++it) check_random(rnd(3, 4), rnd(6, 9));

    {  // Layout sample (Luogu P4878): like 1 3 10, like 2 4 20, dislike 2 3 3, and the line order
        DifferenceConstraints dc(4);
        dc.add_le(1, 3, 10);
        dc.add_le(2, 4, 20);
        dc.add_ge(2, 3, 3);
        for (int i = 1; i < 4; ++i) dc.add_le(i + 1, i, 0);
        assert(dc.solve());
        assert((dc.x == vector<long long>{0, -3, -3, 0, 0}));
        assert(dc.max_gap(1, 4) == 27);
        assert(dc.max_gap(1, 2) == 7 && dc.max_gap(1, 3) == 10);
        assert(-dc.max_gap(4, 1) == 3);  // smallest x_4 - x_1
    }
    {  // kit edge case 2: cows 2, 3 "at most 1" and "at least 5"; cow 1 reaches nothing
        DifferenceConstraints dc(4);
        dc.add_le(2, 3, 1);
        dc.add_ge(2, 3, 5);
        for (int i = 1; i < 4; ++i) dc.add_le(i + 1, i, 0);
        assert(!dc.solve());
        assert(dc.max_gap(1, 4) == INF);  // a run from cow 1 alone would say "unbounded"
    }
    {  // Check Yourself: x2 - x1 >= 2, x3 - x2 > 1 (integers: >= 2), x3 - x1 <= 4
        DifferenceConstraints dc(3);
        dc.add_ge(1, 2, 2);
        dc.add_ge(2, 3, 2);
        dc.add_le(1, 3, 4);
        assert(dc.solve());
        assert(dc.max_gap(1, 3) == 4 && -dc.max_gap(3, 1) == 4);
        DifferenceConstraints wrong(3);  // "> 1" read as ">= 1"
        wrong.add_ge(1, 2, 2);
        wrong.add_ge(2, 3, 1);
        wrong.add_le(1, 3, 4);
        assert(wrong.solve() && -wrong.max_gap(3, 1) == 3);
    }
    {  // P5960 sample: x1 - x2 <= 3, x2 - x3 <= -2, x1 - x3 <= 1
        DifferenceConstraints dc(3);
        dc.add_le(2, 1, 3);
        dc.add_le(3, 2, -2);
        dc.add_le(3, 1, 1);
        assert(dc.solve());
        assert((dc.x == vector<long long>{0, 0, -2, 0}));
    }
    cout << "difference-constraints: all tests passed\n";
    return 0;
}
