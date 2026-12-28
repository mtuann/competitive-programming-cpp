// Stress test for floor-sum.cpp: floor_sum, mod_sum, count_mod_below, min_mod and floor_sums against direct loops for every
// small (n, m, a, b), including negative a and b; random mid-size cases; and large n, m near 2^32 against an
// independent __int128 recursion (the "inclusive, swap at the origin" form of the floor sum).
#define main template_demo_main
#include "floor-sum.cpp"
#undef main

#include <cassert>
#include <random>

using i128 = __int128;

// floor division that rounds toward minus infinity for any sign of x (m > 0)
long long fdiv(long long x, long long m) { return x / m - ((x % m != 0) && (x < 0)); }

long long brute_floor(long long n, long long m, long long a, long long b) {
    long long s = 0;
    for (long long i = 0; i < n; ++i) s += fdiv(a * i + b, m);
    return s;
}
long long brute_mod_sum(long long n, long long m, long long a, long long b) {
    long long s = 0;
    for (long long i = 0; i < n; ++i) s += safe_mod(a * i + b, m);
    return s;
}
long long brute_count(long long n, long long m, long long a, long long b, long long c) {
    long long s = 0;
    for (long long i = 0; i < n; ++i) s += safe_mod(a * i + b, m) < c;
    return s;
}
long long brute_min(long long n, long long m, long long a, long long b) {
    long long r = m;
    for (long long i = 0; i < n; ++i) r = min(r, safe_mod(a * i + b, m));
    return r;
}

// g(a, b, c, k) = sum_{i=0}^{k} floor((a i + b) / c), a, b >= 0, c >= 1 (OI Wiki form: inclusive range,
// the swap counts rows from the origin and uses c - b - 1). Independent of the template's loop.
i128 g_incl(i128 a, i128 b, i128 c, i128 k) {
    if (k < 0) return 0;
    if (a == 0) return (b / c) * (k + 1);
    if (a >= c || b >= c) return (a / c) * k * (k + 1) / 2 + (b / c) * (k + 1) + g_incl(a % c, b % c, c, k);
    i128 t = (a * k + b) / c;
    return k * t - g_incl(c, c - b - 1, a, t - 1);
}

void check_sums(long long n, long long m, long long a, long long b) {
    i128 f = 0, g = 0, h = 0;
    for (long long i = 0; i < n; ++i) {
        i128 v = ((i128)a * i + b) / m;
        f += v, g += i * v, h += v * v;
    }
    FloorSums s = floor_sums(n, m, a, b);
    assert(s.f == f && s.g == g && s.h == h);
}

// AtCoder ABC402 G: sum of ((a k + b1) mod m) * ((a k + b2) mod m) over k in [0, n), 0 <= a, b1, b2 < m
long long prod_mod_sum(long long n, long long m, long long a, long long b1, long long b2) {
    if (b1 > b2) swap(b1, b2);
    FloorSums s1 = floor_sums(n, m, a, b1), s2 = floor_sums(n, m, a, b2);
    i128 k1 = (i128)n * (n - 1) / 2, k2 = (i128)n * (n - 1) * (2 * n - 1) / 6;
    i128 xx = (i128)a * a * k2 + (i128)a * (b1 + b2) * k1 + (i128)b1 * b2 * n;
    i128 xq = a * s2.g + b1 * s2.f + a * s1.g + b2 * s1.f;
    i128 qq = (s1.h + s2.h - (s2.f - s1.f)) / 2;
    return (long long)(xx - m * xq + (i128)m * m * qq);
}

int main() {
    // worked example and the samples of Library Checker Sum of Floor of Linear
    assert(floor_sum(6, 5, 4, 3) == 13);
    assert(floor_sum(4, 10, 6, 3) == 3);
    assert(floor_sum(1, 1, 0, 0) == 0);
    assert(floor_sum(31415, 92653, 58979, 32384) == 314095480);
    assert(floor_sum(1000000000, 1000000000, 999999999, 999999999) == 499999999500000000LL);
    assert(floor_sum(0, 7, 3, 2) == 0);
    // applications on the worked example
    assert(mod_sum(6, 5, 4, 3) == 13 && count_mod_below(6, 5, 4, 3, 2) == 2 && min_mod(6, 5, 4, 3) == 0);
    // min_of_mod_of_linear sample rows: 13 10 11 with n = 1..3
    assert(min_mod_bsearch(3, 13, 10, 11) == 5 && min_mod(1, 13, 10, 11) == 11 && min_mod(2, 13, 10, 11) == 8 && min_mod(3, 13, 10, 11) == 5);

    // every small case, negative a and b included
    for (long long n = 0; n <= 9; ++n)
        for (long long m = 1; m <= 9; ++m)
            for (long long a = -20; a <= 20; ++a)
                for (long long b = -20; b <= 20; ++b) {
                    assert(floor_sum(n, m, a, b) == brute_floor(n, m, a, b));
                    assert((long long)mod_sum(n, m, a, b) == brute_mod_sum(n, m, a, b));
                    for (long long c = 0; c <= m; ++c) assert(count_mod_below(n, m, a, b, c) == brute_count(n, m, a, b, c));
                    if (n >= 1) assert(min_mod(n, m, a, b) == brute_min(n, m, a, b) && min_mod_bsearch(n, m, a, b) == brute_min(n, m, a, b));
                }

    // the three sums f, g, h: every small case, n = 0, a >= m and b >= m included
    for (long long n = 0; n <= 12; ++n)
        for (long long m = 1; m <= 12; ++m)
            for (long long a = 0; a <= 30; ++a)
                for (long long b = 0; b <= 30; ++b) check_sums(n, m, a, b);
    // ABC402 G: the samples, then every small case
    assert(prod_mod_sum(4, 7, 2, 1, 4) == 27 && prod_mod_sum(12, 15, 2, 8, 7) == 866 && prod_mod_sum(777, 1, 0, 0, 0) == 0);
    assert(prod_mod_sum(100, 101, 0, 100, 100) == 1000000 && prod_mod_sum(402, 402, 4, 19, 256) == 13728568);
    for (long long n = 1; n <= 8; ++n)
        for (long long m = 1; m <= 8; ++m)
            for (long long a = 0; a < m; ++a)
                for (long long b1 = 0; b1 < m; ++b1)
                    for (long long b2 = 0; b2 < m; ++b2) {
                        long long want = 0;
                        for (long long k = 0; k < n; ++k) want += (a * k + b1) % m * ((a * k + b2) % m);
                        assert(prod_mod_sum(n, m, a, b1, b2) == want);
                    }

    std::mt19937_64 rng(2026);
    // mid-size: n up to 3000, m up to 10^9
    for (int it = 0; it < 3000; ++it) {
        long long n = rng() % 3000 + 1, m = rng() % 1000000000 + 1;
        long long a = rng() % (2 * m), b = rng() % (2 * m);
        if (rng() % 4 == 0) a = -a;
        if (rng() % 4 == 0) b = -b;
        assert(floor_sum(n, m, a, b) == brute_floor(n, m, a, b));
        check_sums(n, m, a < 0 ? -a : a, b < 0 ? -b : b);
        assert((long long)mod_sum(n, m, a, b) == brute_mod_sum(n, m, a, b));
        long long c = rng() % (m + 1);
        assert(count_mod_below(n, m, a, b, c) == brute_count(n, m, a, b, c));
        assert(min_mod(n, m, a, b) == brute_min(n, m, a, b));
        if (it % 10 == 0) assert(min_mod_bsearch(n, m, a, b) == brute_min(n, m, a, b));
    }
    // large: n, m near 2^32 (a*n + b near 2^64), compared modulo 2^64 with the i128 recursion
    const long long LIM = 1LL << 32;
    for (int it = 0; it < 20000; ++it) {
        long long n = LIM - 1 - (long long)(rng() % (it % 2 ? LIM : 1000));
        long long m = LIM - 1 - (long long)(rng() % (it % 3 ? LIM - 1 : 1000));
        long long a = rng() % m, b = rng() % m;
        if (it % 5 == 0) a = m - 1, b = m - 1;
        ull got = floor_sum_unsigned(n, m, a, b);
        ull want = (ull)g_incl(a, b, m, n - 1);
        assert(got == want);
        // mod_sum is below n * m < 2^64: exact
        i128 ms = (i128)a * ((i128)n * (n - 1) / 2) + (i128)b * n - (i128)m * g_incl(a, b, m, n - 1);
        assert(mod_sum(n, m, a, b) == (ull)ms);
    }
    // min_mod at n, m near 10^9: the recursion against the binary search
    for (int it = 0; it < 2000; ++it) {
        long long m = rng() % 1000000000 + 1, n = rng() % 1000000000 + 1, a = rng() % m, b = rng() % m;
        if (it % 4 == 0) a = m - 1, b = m - 1, n = m;
        assert(min_mod(n, m, a, b) == min_mod_bsearch(n, m, a, b));
    }
    // Fibonacci moduli: the most rounds of the loop
    long long f0 = 1, f1 = 1;
    while (f1 < (1LL << 31)) {
        long long f2 = f0 + f1;
        f0 = f1, f1 = f2;
        assert(floor_sum_unsigned(1000000000, f1, f0, f1 - 1) == (ull)g_incl(f0, f1 - 1, f1, 999999999));
    }
    return 0;
}
