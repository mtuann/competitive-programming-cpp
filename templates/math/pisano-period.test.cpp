// Stress test: pisano(m) against pisano_brute(m) for every m <= 3000 and random m up to 10^6 (and prime
// powers 2^k, 3^k, 5^k, 7^k); pi(m) <= 6m with equality exactly for m = 2 * 5^k (m <= 3000); pi(m) even for
// m > 2; pi(lcm) = lcm of the periods on random coprime pairs; fib_pair against the plain loop; F(n) mod m
// for n with up to 38 digits (as unsigned __int128) against fib_mod_decimal; the HDU 3977 samples
// (11 -> 10, 19 -> 18, 61 -> 60, 17 -> 36, 67890 -> 4440); the page's table pi(1..12) and pi(1000) = 1500.
#define main template_demo_main
#include "pisano-period.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

int main() {
    // fib_pair against the loop
    for (u64 m : {1ULL, 2ULL, 7ULL, 10ULL, 1000ULL, 1000000007ULL, (1ULL << 61) - 1}) {
        u64 a = 0, b = 1 % m;
        for (u64 n = 0; n <= 300; ++n) {
            assert(fib_pair(n, m) == make_pair(a, b));
            u64 c = (u64)(((u128)a + b) % m);
            a = b, b = c;
        }
    }
    for (u64 m = 1; m <= 3000; ++m) {
        u64 p = pisano(m), q = pisano_brute(m);
        assert(p == q);
        assert(p <= 6 * m);
        bool two_five = false;
        for (u64 t = 10; t <= m; t *= 5) two_five |= (t == m);
        assert((p == 6 * m) == two_five);
        if (m > 2) assert(p % 2 == 0);
    }
    mt19937_64 rng(5);
    for (int it = 0; it < 200; ++it) {
        u64 m = 1 + rng() % 1000000;
        assert(pisano(m) == pisano_brute(m));
    }
    for (u64 base : {2ULL, 3ULL, 5ULL, 7ULL, 11ULL})
        for (u64 m = base * base; m <= 2000000; m *= base) assert(pisano(m) == pisano_brute(m));
    for (int it = 0; it < 200; ++it) {
        u64 a = 1 + rng() % 2000, b = 1 + rng() % 2000;
        if (gcd(a, b) != 1) continue;
        u64 pa = pisano(a), pb = pisano(b);
        assert(pisano(a * b) == pa / gcd(pa, pb) * pb);
    }
    // F(n) mod m for n up to about 10^38 given as a decimal string
    for (int it = 0; it < 300; ++it) {
        u128 n = ((u128)rng() << 64 | rng()) >> (rng() % 128);
        string s;
        u128 t = n;
        do s.insert(s.begin(), char('0' + (int)(t % 10))), t /= 10; while (t > 0);
        u64 m = 1 + rng() % (it < 150 ? 1000 : 1000000000);
        assert(fib_mod_decimal(s, m) == fib_pair(n, m).first);
    }
    assert(fib_mod_decimal("0", 7) == 0 && fib_mod_decimal("1", 1) == 0 && fib_mod_decimal("00010", 1000) == 55);
    // HDU 3977 samples (their f(0) = f(1) = 1 is a shift of the sequence: same period)
    assert(pisano(11) == 10 && pisano(19) == 18 && pisano(61) == 60 && pisano(17) == 36 && pisano(67890) == 4440);
    vector<u64> first = {1, 3, 8, 6, 20, 24, 16, 12, 24, 60, 10, 24};
    for (u64 m = 1; m <= 12; ++m) assert(pisano(m) == first[m - 1]);
    assert(pisano(1000) == 1500);
    // large primes: the period divides p - 1 or 2 (p + 1) and is a period
    for (u64 p : {1000000007ULL, 998244353ULL, 999999999989ULL}) {
        u64 k = pisano(p);
        assert(fib_pair(k, p) == make_pair(0ULL, 1ULL));
        assert((p - 1) % k == 0 || (2 * (p + 1)) % k == 0);
    }
    puts("pisano-period: all tests passed");
    return 0;
}
