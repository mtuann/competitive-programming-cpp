// Stress test: primitive_root_prime against the definition (the powers g^1..g^(p-1) hit every
// nonzero residue) for every prime p < 3000, the page's worked example (p = 41: 2, 3, 4, 5 rejected,
// 6 accepted), the known roots of the NTT primes, and large primes up to 10^12 checked by the order
// computed from all divisors of p - 1. Also checks that the result has order exactly p - 1, and
// distinct_prime_divisors_trial against a brute force (n < 3000 and multiples of 97 up to 10^5).
#define main template_demo_main
#include "primitive-root-prime.cpp"
#undef main

#include <cassert>
#include <cstdio>

static bool generates_all(u64 g, u64 p) {  // definition: g^1..g^(p-1) are all different
    vector<char> seen(p, 0);
    u64 x = 1;
    for (u64 k = 1; k < p; ++k) {
        x = x * g % p;
        if (seen[x]) return false;
        seen[x] = 1;
    }
    return true;
}
static bool is_prime_small(u64 n) {
    if (n < 2) return false;
    for (u64 d = 2; d * d <= n; ++d)
        if (n % d == 0) return false;
    return true;
}
static u64 order_by_divisors(u64 g, u64 p) {  // smallest divisor d of p - 1 with g^d = 1
    u64 n = p - 1, best = n;
    for (u64 d = 1; d * d <= n; ++d)
        if (n % d == 0) {
            if (pow_mod(g, d, p) == 1) return d;
            if (pow_mod(g, n / d, p) == 1) best = min(best, n / d);
        }
    return best;
}

int main() {
    assert(primitive_root_prime(2) == 1 && primitive_root_prime(3) == 2 && primitive_root_prime(41) == 6);
    assert(pow_mod(2, 20, 41) == 1 && pow_mod(3, 8, 41) == 1 && pow_mod(4, 20, 41) == 1 && pow_mod(5, 20, 41) == 1);
    assert(pow_mod(6, 20, 41) == 40 && pow_mod(6, 8, 41) == 10);
    assert(primitive_root_prime(998244353) == 3 && primitive_root_prime(167772161) == 3);
    assert(primitive_root_prime(469762049) == 3 && primitive_root_prime(1000000007) == 5);
    assert(primitive_root_prime(892371481) == 58 && primitive_root_prime(999999999959ULL) == 7);
    assert((distinct_prime_divisors_trial(40) == vector<u64>{2, 5}));
    assert((distinct_prime_divisors_trial(892371480) == vector<u64>{2, 3, 5, 7, 11, 13, 17, 19, 23}));

    for (u64 n = 1; n <= 100000; ++n) {  // the factorisation against a brute force
        vector<u64> want;
        for (u64 d = 2; d <= n; ++d)
            if (n % d == 0 && is_prime_small(d)) want.push_back(d);
        if (n % 97 == 0 || n < 3000) assert(distinct_prime_divisors_trial(n) == want);
    }
    int primes = 0;
    for (u64 p = 2; p < 3000; ++p) {
        if (!is_prime_small(p)) continue;
        ++primes;
        u64 g = primitive_root_prime(p);
        assert(generates_all(g, p));
        for (u64 h = 1; h < g; ++h) assert(!generates_all(h, p) || p == 2);  // smallest
    }
    for (u64 p : {1000003ULL, 999999937ULL, 1000000000039ULL, 999999999989ULL}) {
        u64 g = primitive_root_prime(p);
        assert(order_by_divisors(g, p) == p - 1);
        for (u64 h = 2; h < g; ++h) assert(order_by_divisors(h, p) < p - 1);
    }
    printf("primitive-root-prime: %d primes below 3000 and the large cases passed\n", primes);
    return 0;
}
