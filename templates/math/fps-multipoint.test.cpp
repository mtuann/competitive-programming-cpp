// Stress test: SubproductTree::evaluate against Horner's rule and SubproductTree::interpolate against
// O(n^2) Lagrange interpolation on random inputs (1..120 points so the recursion passes the 32-point
// Horner cutoff, repeated points for evaluation, deg f below, equal to and far above the number of points,
// points 0 and MOD - 1), the Library Checker samples, and 3000 points / 2000 points checked by Horner.
#define main template_demo_main
#include "fps-multipoint.cpp"
#undef main

#include <cstdio>
#include <random>

static int horner(const vector<int>& f, int x) {
    long long s = 0;
    for (int j = (int)f.size() - 1; j >= 0; --j) s = (s * x + f[j]) % MOD;
    return (int)s;
}

static vector<int> naive_interpolate(const vector<int>& xs, const vector<int>& ys) {
    int n = (int)xs.size();
    vector<long long> res(n, 0);
    for (int i = 0; i < n; ++i) {
        vector<long long> basis = {1};                               // prod_{j != i} (x - x_j)
        long long denom = 1;
        for (int j = 0; j < n; ++j) {
            if (j == i) continue;
            vector<long long> nb(basis.size() + 1, 0);
            for (size_t k = 0; k < basis.size(); ++k) {
                nb[k + 1] = (nb[k + 1] + basis[k]) % MOD;
                nb[k] = (nb[k] + basis[k] * (MOD - xs[j])) % MOD;
            }
            basis = nb;
            denom = denom * ((xs[i] - xs[j] + MOD) % MOD) % MOD;
        }
        long long coefficient = 1LL * ys[i] * mod_pow((int)denom, MOD - 2) % MOD;
        for (int k = 0; k < n; ++k) res[k] = (res[k] + basis[k] * coefficient) % MOD;
    }
    return vector<int>(res.begin(), res.end());
}

int main() {
    assert((SubproductTree({5, 6, 7, 8, 9}).evaluate({1, 2, 3, 4}) == vector<int>{586, 985, 1534, 2257, 3178}));
    assert((SubproductTree({10000000}).evaluate({10000000}) == vector<int>{10000000}));
    assert((SubproductTree({5, 6, 7, 8, 9}).interpolate({586, 985, 1534, 2257, 3178}) == vector<int>{1, 2, 3, 4, 0}));
    assert((SubproductTree({10000000}).interpolate({10000000}) == vector<int>{10000000}));

    mt19937_64 rng(2024);
    auto rnd = [&](long long lo, long long hi) { return (int)(lo + (long long)(rng() % (unsigned long long)(hi - lo + 1))); };
    for (int it = 0; it < 400; ++it) {
        int n = it % 4 == 0 ? rnd(33, 120) : rnd(1, 40);
        int deg = it % 3 == 0 ? rnd(1, 3 * n) : rnd(1, n + 1);
        vector<int> xs(n), f(deg);
        for (auto& x : xs) x = it % 5 == 0 ? rnd(0, 6) : rnd(0, MOD - 1);   // repeats allowed here
        if (it % 7 == 0) xs[0] = MOD - 1;
        for (auto& c : f) c = rnd(0, MOD - 1);
        SubproductTree tree(xs);
        vector<int> got = tree.evaluate(f);
        for (int i = 0; i < n; ++i) assert(got[i] == horner(f, xs[i]));
    }
    for (int it = 0; it < 300; ++it) {
        int n = it % 4 == 0 ? rnd(33, 90) : rnd(1, 40);
        vector<int> xs, ys(n);
        vector<char> seen;
        while ((int)xs.size() < n) {                                 // distinct points
            int x = it % 5 == 0 ? rnd(0, 200) : rnd(0, MOD - 1);
            bool dup = false;
            for (int y : xs) dup |= y == x;
            if (!dup) xs.push_back(x);
        }
        for (auto& y : ys) y = rnd(0, MOD - 1);
        assert(SubproductTree(xs).interpolate(ys) == naive_interpolate(xs, ys));
    }

    for (int n : {3000, 2000}) {
        vector<int> xs(n), f(n), ys(n);
        for (int i = 0; i < n; ++i) xs[i] = (int)((1LL * i * 7919 + 13) % MOD);   // distinct
        for (auto& c : f) c = rnd(0, MOD - 1);
        for (auto& y : ys) y = rnd(0, MOD - 1);
        SubproductTree tree(xs);
        vector<int> got = tree.evaluate(f);
        for (int i = 0; i < n; ++i) assert(got[i] == horner(f, xs[i]));
        vector<int> c = tree.interpolate(ys);
        for (int i = 0; i < n; ++i) assert(horner(c, xs[i]) == ys[i]);
    }
    puts("fps-multipoint: all tests passed");
    return 0;
}
