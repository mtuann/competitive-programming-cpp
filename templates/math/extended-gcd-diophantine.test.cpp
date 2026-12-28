// Stress test: ext_gcd, find_any_diophantine, shift_solution and inverse_mod against brute force.
#define main template_demo_main
#include "extended-gcd-diophantine.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>

static long long brute_gcd(long long a, long long b) {
    a = llabs(a), b = llabs(b);
    while (b) { long long t = a % b; a = b; b = t; }
    return a;
}

int main() {
    // The worked example on the topic page: 99 * (-11) + 78 * 14 = 3.
    {
        long long x, y;
        assert(ext_gcd(99, 78, x, y) == 3 && x == -11 && y == 14);
        assert(ext_gcd(240, 46, x, y) == 2 && 240 * x + 46 * y == 2);
        assert(ext_gcd(0, 5, x, y) == 5 && x == 0 && y == 1);
        assert(ext_gcd(5, 0, x, y) == 5 && x == 1 && y == 0);
        assert(ext_gcd(0, 0, x, y) == 0);
    }
    // Every pair in a box, including negative values and zeros.
    for (long long a = -60; a <= 60; ++a)
        for (long long b = -60; b <= 60; ++b) {
            long long x, y;
            long long g = ext_gcd(a, b, x, y);
            assert(g == brute_gcd(a, b));
            assert(a * x + b * y == g);
            if (a != 0 && b != 0) assert(llabs(x) <= llabs(b) && llabs(y) <= llabs(a));
        }
    // Diophantine: solvable exactly when g | c; every shifted solution still solves it.
    mt19937_64 rng(20261202);
    for (int round = 0; round < 20000; ++round) {
        long long a = (long long)(rng() % 201) - 100, b = (long long)(rng() % 201) - 100, c = (long long)(rng() % 2001) - 1000;
        long long x, y, g;
        bool ok = find_any_diophantine(a, b, c, x, y, g);
        bool exists = false;
        for (long long X = -1000; X <= 1000 && !exists; ++X)
            if (b == 0 ? a * X == c : (c - a * X) % b == 0) exists = true;
        if (a == 0 && b == 0) exists = (c == 0);
        assert(ok == exists);
        if (ok) {
            assert(a * x + b * y == c);
            if (g != 0)
                for (long long t = -3; t <= 3; ++t) {
                    long long xs = x, ys = y;
                    shift_solution(xs, ys, a / g, b / g, t);
                    assert(a * xs + b * ys == c);
                }
        }
    }
    // 0x + 0y = c: only c = 0 has a solution, and then g = 0.
    {
        long long x, y, g;
        assert(find_any_diophantine(0, 0, 0, x, y, g) && g == 0);
        assert(!find_any_diophantine(0, 0, 5, x, y, g) && !find_any_diophantine(0, 0, -3, x, y, g));
    }
    // Large coefficients near 1e9 (the limits in the header comment).
    {
        long long x, y, g;
        assert(find_any_diophantine(999999937, 999999929, 1000000000, x, y, g));
        assert((__int128)999999937 * x + (__int128)999999929 * y == 1000000000);
    }
    // inverse_mod: matches a search for every a, m up to 60; -1 exactly when gcd(a, m) != 1.
    for (long long m = 1; m <= 60; ++m)
        for (long long a = -60; a <= 60; ++a) {
            long long inv = inverse_mod(a, m);
            long long want = -1;
            for (long long t = 0; t < m; ++t)
                if ((((a % m) + m) % m * t) % m == 1 % m) { want = t; break; }
            assert(inv == want);
        }
    assert(inverse_mod(3, 11) == 4 && inverse_mod(2, 6) == -1);
    assert(inverse_mod(999999999, 1000000007) * 999999999 % 1000000007 == 1);
    cout << "extended-gcd-diophantine: ok\n";
    return 0;
}
