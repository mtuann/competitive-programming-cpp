// Template: factor a 64-bit integer: Miller-Rabin primality gate + Pollard's rho with Brent's cycle finding
// Signal: "factor n", "the prime factors / divisors / phi of n" for n up to 1e18 (or 2^64 - 1);
//         trial division up to sqrt(n) = 1e9 is too slow.
// Assumes: 1 <= n < 2^64, unsigned 64-bit; GCC/Clang unsigned __int128. No input arrays; the result is
//          a vector (0-based) of the prime factors in ascending order, with multiplicity; factorize(1) = {}.
// Exposes: mul_mod(a, b, m), pow_mod(a, e, m), is_prime(n), rho_attempt(n, x0, c), pollard_rho(n),
//          factorize(n).
// Complexity: heuristic expected O(sqrt(p)) multiplications to split off the smallest prime p of n,
//             so O(n^(1/4)) per split; measured 0.5-2 ms for a semiprime near 1e18 with two 9-digit
//             primes; O(log n) memory (at most 64 factors).
// Main trap: no primality gate (rho never splits a prime), accepting d == n as a split, a fixed
//            (x0, c) with no retry, or a * b % m in 64 bits.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/pollard-rho/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/pollard-rho/factorize/

#include <algorithm>
#include <chrono>
#include <iostream>
#include <numeric>
#include <random>
#include <vector>

using namespace std;
using u64 = unsigned long long;
using u128 = unsigned __int128;

u64 mul_mod(u64 a, u64 b, u64 m) {
    return (u64)((u128)a * b % m);
}

u64 pow_mod(u64 a, u64 e, u64 m) {
    u64 result = 1 % m;
    a %= m;
    while (e > 0) {
        if (e & 1) result = mul_mod(result, a, m);
        a = mul_mod(a, a, m);
        e >>= 1;
    }
    return result;
}

// Deterministic Miller-Rabin for every 64-bit n (the twelve prime bases; see the Primality Testing page).
bool is_prime(u64 n) {
    if (n < 2) return false;
    if (n % 2 == 0) return n == 2;
    u64 d = n - 1;
    int s = 0;
    while ((d & 1) == 0) {
        d >>= 1;
        ++s;
    }
    for (u64 a : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
        if (n == a) return true;
        u64 x = pow_mod(a, d, n);
        if (x == 1 || x == n - 1) continue;
        bool composite = true;
        for (int r = 1; r < s && composite; ++r) {
            x = mul_mod(x, x, n);
            if (x == n - 1) composite = false;
        }
        if (composite) return false;
    }
    return true;
}

// One rho walk x -> x^2 + c (mod n) from x0, Brent's cycle finding, gcds batched over BATCH steps.
// Returns a divisor of n greater than 1: a proper divisor, or n itself when this (x0, c) failed.
const u64 BATCH = 128;
u64 rho_attempt(u64 n, u64 x0, u64 c) {
    auto f = [&](u64 v) { return (u64)(((u128)v * v + c) % n); };
    u64 x = x0, y = x0, saved = x0, q = 1, g = 1;
    for (u64 r = 1; g == 1; r <<= 1) {
        x = y;                                    // the tortoise waits here
        for (u64 i = 0; i < r; ++i) y = f(y);     // the hare jumps r steps ahead
        for (u64 k = 0; k < r && g == 1; k += BATCH) {
            saved = y;
            for (u64 i = 0; i < min(BATCH, r - k); ++i) {
                y = f(y);
                q = mul_mod(q, x > y ? x - y : y - x, n);
            }
            g = gcd(q, n);
        }
    }
    if (g == n) {                                 // the batch overshot: replay it one step at a time
        do {
            saved = f(saved);
            g = gcd(x > saved ? x - saved : saved - x, n);
        } while (g == 1);
    }
    return g;
}

mt19937_64 rng((u64)chrono::steady_clock::now().time_since_epoch().count());

// A proper divisor of a composite n > 1.
u64 pollard_rho(u64 n) {
    if (n % 2 == 0) return 2;
    while (true) {
        u64 d = rho_attempt(n, rng() % n, rng() % (n - 1) + 1);
        if (d != n) return d;                     // d == n: retry with a new start and constant
    }
}

void factor_rec(u64 n, vector<u64>& out) {
    if (n == 1) return;
    if (is_prime(n)) {
        out.push_back(n);
        return;
    }
    u64 d = pollard_rho(n);
    factor_rec(d, out);
    factor_rec(n / d, out);
}

vector<u64> factorize(u64 n) {
    vector<u64> primes;
    factor_rec(n, primes);
    sort(primes.begin(), primes.end());
    return primes;
}

int main() {
    // 8051 = 83 * 97; 4295098369 = 65537^2; 2^64 - 1 = 3 * 5 * 17 * 257 * 641 * 65537 * 6700417.
    for (u64 n : {8051ULL, 4295098369ULL, 999381247093216751ULL, 18446744073709551615ULL}) {
        cout << n << ':';
        for (u64 p : factorize(n)) cout << ' ' << p;
        cout << '\n';
    }
    return 0;
}
