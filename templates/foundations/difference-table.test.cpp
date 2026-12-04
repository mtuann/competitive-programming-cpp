// Checks: random integer-valued polynomials of degree 0..5 (also with rational coefficients such as
// n(n+1)/2) are recognized with the right degree from d + 3 values and evaluated exactly far away
// (also at n <= 0); 2^n and Fibonacci are never called polynomials; two entries never confirm a
// row; the numbers of the topic page (Two Knights, attacking pairs, the circle regions, 0 6 28).
#define main template_demo_main
#include "difference-table.cpp"
#undef main

#include <cassert>
#include <random>

// p(n) = sum_j coef[j] * C(n - 1, j): every integer-valued polynomial has this form (integer coef).
long long binom_poly(const vector<long long> &coef, long long n) {
    __int128 s = 0, c = 1;
    for (int j = 0; j < (int)coef.size(); ++j) {
        if (j > 0) c = c * (n - j) / j;
        s += c * coef[j];
    }
    return (long long)s;
}

int main() {
    mt19937_64 rng(20261204);
    // 1) Random polynomials: degree d with nonzero leading coefficient.
    for (int iter = 0; iter < 3000; ++iter) {
        int d = (int)(rng() % 6);
        vector<long long> coef(d + 1);
        for (auto &c : coef) c = (long long)(rng() % 41) - 20;
        if (coef[d] == 0) coef[d] = 7;
        int m = d + 3 + (int)(rng() % 4);
        vector<long long> f(m);
        for (int i = 0; i < m; ++i) f[i] = binom_poly(coef, i + 1);
        assert(guess_degree(f) == d);
        auto rows = difference_table(f);
        assert((int)rows.size() == m);
        for (int j = 0; j <= d; ++j) assert(rows[j][0] == coef[j]);
        for (int t = 0; t < 5; ++t) {
            long long n = (long long)(rng() % 2001) - 50;
            assert(newton_value(rows, d, n) == binom_poly(coef, n));
        }
    }
    // 2) Not polynomials: powers of two and Fibonacci, 3..30 values.
    for (int m = 3; m <= 30; ++m) {
        vector<long long> p(m), fib(m);
        for (int i = 0; i < m; ++i) {
            p[i] = 1LL << i;
            fib[i] = i < 2 ? 1 : fib[i - 1] + fib[i - 2];
        }
        assert(guess_degree(p) == -1);
        assert(guess_degree(fib) == -1);
    }
    // 3) Too few values: 0 6 28 is a quadratic and anything else, never a confirmed guess.
    assert(guess_degree({0, 6, 28}) == -1);
    assert(guess_degree({0, 6, 28}, 1) == 2);   // what an unchecked guess would say
    {
        auto rows = difference_table({0, 6, 28});
        assert(newton_value(rows, 2, 4) == 66);  // the wrong prediction; the real f(4) is 96
    }
    assert(guess_degree({5}) == -1);
    assert(guess_degree({5, 5, 5}) == 0);
    // 4) The page's numbers.
    vector<long long> knights = {0, 6, 28, 96, 252, 550, 1056, 1848};
    assert(guess_degree(knights) == 4);
    {
        auto rows = difference_table(knights);
        assert(rows[4] == vector<long long>({12, 12, 12, 12}));
        for (long long k = 1; k <= 10000; ++k) assert(newton_value(rows, 4, k) == k * k * (k * k - 1) / 2 - 4 * (k - 1) * (k - 2));
        assert(newton_value(rows, 4, 9) == 3016 && newton_value(rows, 4, 10) == 4662);
    }
    vector<long long> attack = {0, 0, 8, 24, 48, 80, 120, 168};
    assert(guess_degree(attack) == 2);
    {
        auto rows = difference_table(attack);
        assert(rows[1] == vector<long long>({0, 8, 16, 24, 32, 40, 48}));
        assert(rows[2] == vector<long long>(6, 8));
        for (long long k = 1; k <= 1000; ++k) assert(newton_value(rows, 2, k) == 4 * (k - 1) * (k - 2));
    }
    assert(guess_degree({1, 2, 4, 8, 16, 31}) == -1);        // row 4 = 1 1: only two entries
    assert(guess_degree({1, 2, 4, 8, 16, 31, 57}) == 4);     // circle regions: C(n,4) + C(n,2) + 1
    {
        auto rows = difference_table({1, 2, 4, 8, 16, 31, 57});
        assert(newton_value(rows, 4, 8) == 99 && newton_value(rows, 4, 12) == 562);
    }
    return 0;
}
