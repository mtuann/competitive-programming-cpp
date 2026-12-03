// Stress test: TwoSat vs a brute force over all 2^n assignments, variables 1..n.
// Claims checked: (1) solve() is false exactly when no assignment satisfies every clause; (2) when it is true,
// value[1..n] satisfies every clause added by add_or, add_imply and force; (3) a chain of 10^6 implications
// (x_1 -> x_2 -> ... -> x_n, forced x_1) runs without recursion and sets every variable true; (4) the same chain
// closed by x_n -> not x_1 is unsatisfiable.
#define main template_demo_main
#include "two-sat.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(1684);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

struct Clause { int a; bool va; int b; bool vb; };

static bool holds(const vector<Clause> &cs, const vector<char> &val) {
    for (const auto &c : cs)
        if (bool(val[c.a]) != c.va && bool(val[c.b]) != c.vb) return false;
    return true;
}

static void check(int n, const vector<Clause> &cs, int kind) {
    TwoSat ts(n);
    for (const auto &c : cs) {
        // add the same clause through the three entry points (all are "p or q")
        if (kind == 1) ts.add_imply(c.a, !c.va, c.b, c.vb);
        else if (kind == 2 && c.a == c.b && c.va == c.vb) ts.force(c.a, c.va);
        else ts.add_or(c.a, c.va, c.b, c.vb);
    }
    bool brute = false;
    vector<char> val(n + 1, 0);
    for (int mask = 0; mask < (1 << n) && !brute; ++mask) {
        for (int i = 1; i <= n; ++i) val[i] = mask >> (i - 1) & 1;
        brute = holds(cs, val);
    }
    bool got = ts.solve();
    assert(got == brute);
    if (got) assert(holds(cs, ts.value));
}

int main() {
    for (int iter = 0; iter < 4000; ++iter) {
        int n = rnd(1, 8), m = rnd(1, 3 * n);
        vector<Clause> cs;
        for (int i = 0; i < m; ++i) {
            Clause c{rnd(1, n), bool(rnd(0, 1)), rnd(1, n), bool(rnd(0, 1))};
            if (rnd(0, 5) == 0) c.b = c.a, c.vb = c.va;  // unit clause
            cs.push_back(c);
        }
        check(n, cs, iter % 3);
    }
    {
        int n = 1000000;
        TwoSat ts(n);
        for (int i = 1; i < n; ++i) ts.add_imply(i, true, i + 1, true);
        ts.force(1, true);
        assert(ts.solve());
        for (int i = 1; i <= n; ++i) assert(ts.value[i]);
        ts.add_imply(n, true, 1, false);
        assert(!ts.solve());
    }
    cout << "two-sat: all tests passed\n";
    return 0;
}
