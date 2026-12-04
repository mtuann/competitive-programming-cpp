// Stress test for stern-brocot.cpp: continued fractions and convergents against exact rational checks
// (value, determinant identity), sb_encode / sb_decode / sb_lca / sb_ancestor against a one-step-at-a-time
// walk, best_bounds and simplest_between against enumerating every fraction with small p, q; then
// random values up to 10^18 for the identities that need no brute force.
#define main template_demo_main
#include "stern-brocot.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>
#include <string>

bool same(Frac a, Frac b) { return a.p == b.p && a.q == b.q; }

// the naive walk: one L or R per step (CP-Algorithms "naive search")
string naive_path(long long p, long long q) {
    Frac lo = {0, 1}, hi = {1, 0}, m = {1, 1};
    string s;
    while (!(m.p == p && m.q == q)) {
        if (cmp({p, q}, m) < 0) { s += 'L'; hi = m; }
        else { s += 'R'; lo = m; }
        m = lo + hi;
    }
    return s;
}
string expand(const vector<pair<char, long long>>& runs) {
    string s;
    for (auto [c, n] : runs) s += string(n, c);
    return s;
}
Frac node_of(const string& s) {  // follow an L/R string one step at a time
    Frac lo = {0, 1}, hi = {1, 0};
    for (char c : s) {
        if (c == 'R') lo = lo + hi;
        else hi = lo + hi;
    }
    return lo + hi;
}

int main() {
    // worked examples of the page
    assert((continued_fraction(415, 93) == vector<long long>{4, 2, 6, 7}));
    auto cv = convergents({4, 2, 6, 7});
    assert(same(cv[0], {4, 1}) && same(cv[1], {9, 2}) && same(cv[2], {58, 13}) && same(cv[3], {415, 93}));
    {
        auto [lo, hi] = best_bounds(415, 93, 50, 50);
        assert(same(lo, {49, 11}) && same(hi, {9, 2}));
        auto [lo2, hi2] = best_bounds(3, 10, 7, 7);  // sample case 1 of Rational Approximation
        assert(same(lo2, {2, 7}) && same(hi2, {1, 3}));
    }
    assert(expand(sb_encode(3, 5)) == "LRL" && expand(sb_encode(5, 11)) == "LLRRRR");
    assert(sb_encode(1, 1).empty());
    assert(same(simplest_between({1, 3}, {1, 2}), {2, 5}));
    assert(same(simplest_between({0, 1}, {1, 0}), {1, 1}) && same(simplest_between({7, 2}, {1, 0}), {4, 1}));
    // the semiconvergent counterexample: pi ~ 3.14159265358979 with q <= 100 is 311/99, not a convergent
    {
        auto [lo, hi] = best_bounds(314159265358979LL, 100000000000000LL, 1000000, 100);
        assert(same(lo, {311, 99}) && same(hi, {22, 7}));
    }

    // continued fractions and convergents: value, reducedness, determinant (-1)^(i-1)
    for (long long q = 1; q <= 120; ++q)
        for (long long p = 0; p <= 240; ++p) {
            auto a = continued_fraction(p, q);
            auto c = convergents(a);
            long long g = gcd(p, q);
            assert(c.back().p == p / g && c.back().q == q / g);
            Frac prev = {1, 0};
            for (size_t i = 0; i < c.size(); ++i) {
                i128 det = (i128)c[i].p * prev.q - (i128)prev.p * c[i].q;
                assert(det == (i % 2 == 0 ? -1 : 1));  // p_i q_{i-1} - p_{i-1} q_i = (-1)^(i-1), i from 0
                assert(gcd(c[i].p, c[i].q) == 1);
                prev = c[i];
            }
        }

    // tree operations against the naive walk, all coprime p, q <= 60
    vector<Frac> all;
    for (long long p = 1; p <= 60; ++p)
        for (long long q = 1; q <= 60; ++q)
            if (gcd(p, q) == 1) all.push_back({p, q});
    for (Frac f : all) {
        auto runs = sb_encode(f.p, f.q);
        string s = naive_path(f.p, f.q);
        assert(expand(runs) == s);
        for (size_t i = 1; i < runs.size(); ++i) assert(runs[i].first != runs[i - 1].first && runs[i].second >= 1);
        auto [lo, hi] = sb_decode(runs);
        assert(same(lo + hi, f));
        assert((i128)hi.p * lo.q - (i128)lo.p * hi.q == 1);  // the bounds are neighbors
        for (long long k = 0; k <= (long long)s.size() + 1; ++k) {
            Frac a = sb_ancestor(f, k);
            if (k > (long long)s.size()) assert(same(a, {0, 0}));
            else assert(same(a, node_of(s.substr(0, k))));
        }
    }
    std::mt19937_64 rng(2026);
    for (int it = 0; it < 20000; ++it) {
        Frac a = all[rng() % all.size()], b = all[rng() % all.size()];
        string sa = naive_path(a.p, a.q), sb = naive_path(b.p, b.q);
        size_t k = 0;
        while (k < sa.size() && k < sb.size() && sa[k] == sb[k]) ++k;
        assert(same(sb_lca(a, b), node_of(sa.substr(0, k))));
    }

    // best_bounds against every reduced p/q with p <= P, q <= Q (p = 0 allowed as 0/1)
    for (int it = 0; it < 4000; ++it) {
        long long P = 1 + rng() % 25, Q = 1 + rng() % 25, x = rng() % 40, y = 1 + rng() % 40;
        if (it % 3 == 0) P = Q;
        Frac best_lo = {0, 1}, best_hi = {1, 0};
        bool has_lo = false, has_hi = false;
        for (long long q = 1; q <= Q; ++q)
            for (long long p = 0; p <= P; ++p) {
                if (gcd(p, q) != 1) continue;
                Frac f = {p, q};
                if (cmp(f, {x, y}) <= 0 && (!has_lo || cmp(f, best_lo) > 0)) best_lo = f, has_lo = true;
                if (cmp(f, {x, y}) >= 0 && (!has_hi || cmp(f, best_hi) < 0)) best_hi = f, has_hi = true;
            }
        auto [lo, hi] = best_bounds(x, y, P, Q);
        assert(same(lo, best_lo) && same(hi, best_hi));
    }

    // simplest_between against the smallest (q, p) strictly inside
    for (int it = 0; it < 4000; ++it) {
        Frac a = {(long long)(rng() % 30), 1 + (long long)(rng() % 30)}, b = {(long long)(rng() % 30), 1 + (long long)(rng() % 30)};
        if (it % 10 == 0) b = {1, 0};
        if (cmp(a, b) >= 0) continue;
        Frac want = {0, 0};
        for (long long q = 1; want.q == 0; ++q)
            for (long long p = 0; p <= 2000; ++p)
                if (cmp({p, q}, a) > 0 && cmp({p, q}, b) < 0) { want = {p, q}; break; }
        assert(same(simplest_between(a, b), want));
    }

    // large values: encode/decode round trip, determinant, best_bounds sandwiches the target
    for (int it = 0; it < 20000; ++it) {
        long long p = 1 + rng() % 1000000000000000000LL, q = 1 + rng() % 1000000000000000000LL;
        if (it % 4 == 0) q = 1 + rng() % 1000;  // long runs
        long long g = gcd(p, q);
        p /= g, q /= g;
        auto runs = sb_encode(p, q);
        assert(runs.size() <= 90);
        auto [lo, hi] = sb_decode(runs);
        assert(same(lo + hi, {p, q}) && (i128)hi.p * lo.q - (i128)lo.p * hi.q == 1);
        long long N = 1 + rng() % 1000000000000000000LL;
        auto [l2, h2] = best_bounds(p, q, N, N);
        assert(cmp(l2, {p, q}) <= 0 && cmp(h2, {p, q}) >= 0);
        assert(l2.p <= N && l2.q <= N && (h2.q == 0 || (h2.p <= N && h2.q <= N)));
        if (cmp(l2, h2) != 0) {
            // neighbors, and their mediant leaves the box: nothing in between fits
            assert((i128)h2.p * l2.q - (i128)l2.p * h2.q == 1);
            Frac m = l2 + h2;
            assert(m.p > N || m.q > N);
        }
    }
    return 0;
}
