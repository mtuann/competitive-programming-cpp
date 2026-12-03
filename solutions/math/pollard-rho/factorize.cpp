// Problem: Factorize
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/factorize
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/pollard-rho/factorize/
// Q <= 100 numbers 1 <= a <= 1e18; print k and the k prime factors in ascending order, with multiplicity.
// The functions are templates/math/pollard-rho-factorize.cpp unchanged.

#include <algorithm>
#include <chrono>
#include <cstdio>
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
    int q;
    if (scanf("%d", &q) != 1) return 0;
    while (q--) {
        u64 a;
        scanf("%llu", &a);
        vector<u64> primes = factorize(a);
        printf("%zu", primes.size());
        for (u64 p : primes) printf(" %llu", p);
        printf("\n");
    }
    return 0;
}
