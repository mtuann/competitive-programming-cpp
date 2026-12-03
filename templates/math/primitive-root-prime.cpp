// Template: primitive root modulo one prime (smallest generator by the prime-divisor test)
// Signal: "print a primitive root / generator modulo p", or a later step needs every nonzero
//   residue written as g^k (discrete logs, k-th roots, NTT roots of unity).
// Assumes: p is prime (2 <= p < 2^63); values are residues 0..p-1 (no arrays); p - 1 is factored by
//   trial division, so p up to about 10^12-10^14 (sqrt(p) steps); for p up to 10^18 replace
//   distinct_prime_divisors_trial by Pollard rho (solutions/math/primitive-root/primitiveroot.cpp).
// Exposes: mul_mod(a, b, mod) (__int128), pow_mod(a, e, mod), distinct_prime_divisors_trial(n),
//   primitive_root_prime(p): the SMALLEST primitive root (1 for p = 2).
// Complexity: O(sqrt(p)) for the factorisation, then O(k log p) per candidate, k = number of
//   distinct prime divisors of p - 1 (k <= 15 below 2^63); the smallest root is small (73 is the
//   largest for p < 10^6). O(k) memory.
// Main trap: testing g^((p-1)/q) only for q = 2, or for exponents that are not (p - 1)/q with q a
//   PRIME divisor; and using the test unchanged for a composite modulus.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/primitive-root/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/primitive-root/primitiveroot/

#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

using u64 = unsigned long long;
using u128 = __uint128_t;

u64 mul_mod(u64 a, u64 b, u64 mod) {
    return static_cast<u64>((static_cast<u128>(a) * b) % mod);
}

u64 pow_mod(u64 a, u64 e, u64 mod) {
    u64 result = 1 % mod;
    a %= mod;
    while (e > 0) {
        if (e & 1ULL) {
            result = mul_mod(result, a, mod);
        }
        a = mul_mod(a, a, mod);
        e >>= 1ULL;
    }
    return result;
}

vector<u64> distinct_prime_divisors_trial(u64 n) {
    vector<u64> factors;
    if ((n & 1ULL) == 0) {
        factors.push_back(2);
        while ((n & 1ULL) == 0) {
            n >>= 1ULL;
        }
    }
    for (u64 d = 3; d <= n / d; d += 2) {
        if (n % d != 0) {
            continue;
        }
        factors.push_back(d);
        while (n % d == 0) {
            n /= d;
        }
    }
    if (n > 1) {
        factors.push_back(n);
    }
    return factors;
}

u64 primitive_root_prime(u64 p) {
    if (p == 2) {
        return 1;
    }
    u64 phi = p - 1;
    vector<u64> factors = distinct_prime_divisors_trial(phi);
    for (u64 g = 2; g < p; ++g) {
        bool ok = true;
        for (u64 q : factors) {
            if (pow_mod(g, phi / q, p) == 1) {
                ok = false;
                break;
            }
        }
        if (ok) {
            return g;
        }
    }
    return 0;
}

int main() {
    for (u64 p : {2ULL, 17ULL, 998244353ULL}) {
        cout << primitive_root_prime(p) << '\n';
    }
    return 0;
}
