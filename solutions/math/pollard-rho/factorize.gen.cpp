// Test generator for Library Checker Factorize: Q, then Q integers a (1 <= Q <= 100, 1 <= a <= 10^18).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  Q <= 6 numbers up to 10^12: random, a product of two random primes, a small prime power
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    Q = 100 numbers up to 10^18; by seed % 5: random; semiprimes p * q with p, q primes in
//          [10^8, 10^9] (the slowest case for rho: the smallest factor is as large as it gets);
//          primes near 10^18 and squares of primes near 10^9; prime powers and products of many
//          small primes; p * (2p - 1) and p * (4p - 3) with both factors prime (strong-pseudoprime shape)
// Edge cases (the largest prime factor stays near or below 10^14, so the brute force finishes):
//   1. the statement sample (1 .. 10)
//   2. a = 1 alone (k = 0: print "0")
//   3. every a from 1 to 100
//   4. prime powers: 2^59, 3^37, 7^21, 101^8, 65537^2, 1000003^2, 999983^3
//   5. Carmichael numbers and strong pseudoprimes: 561 1105 1729 2047 4033 4681 3215031751
//      2152302898747 3474749660383 341550071728321
//   6. the 7-base Miller-Rabin bases and their neighbours (325, 9375, ..., 1795265022, each +-1):
//      a base equal to n must not be taken as a witness
//   7. many small primes: 2 * 3 * ... * 47 = 614889782588491410 and 897612484786617600 (most divisors below 1e18)
//   8. a big prime cofactor: 99999999999973 (prime), 6 * 99999999999973, 9973 * 99999999999973
//   9. balanced semiprimes 9999991 * 9999973, 1000003 * 999983, 3599 = 59 * 61 (the worked example)
//  10. Q = 100 copies of 4295098369 = 65537^2 (repeated work, a square of a prime)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef unsigned long long u64;
typedef unsigned __int128 u128;

mt19937_64 rng;
u64 rnd(u64 lo, u64 hi) { return lo + rng() % (hi - lo + 1); }
u64 pw(u64 a, u64 e, u64 m) {
    u64 r = 1 % m;
    for (a %= m; e; e >>= 1, a = (u128)a * a % m)
        if (e & 1) r = (u128)r * a % m;
    return r;
}
bool is_prime(u64 n) {  // deterministic Miller-Rabin for 64-bit n
    if (n < 2) return false;
    for (u64 p : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37})
        if (n % p == 0) return n == p;
    u64 d = n - 1;
    int s = 0;
    while (d % 2 == 0) d /= 2, ++s;
    for (u64 a : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
        u64 x = pw(a, d, n);
        if (x == 1 || x == n - 1) continue;
        bool comp = true;
        for (int r = 1; r < s && comp; ++r) {
            x = (u128)x * x % n;
            if (x == n - 1) comp = false;
        }
        if (comp) return false;
    }
    return true;
}
u64 rand_prime(u64 lo, u64 hi) {
    for (;;) {
        u64 p = rnd(lo, hi);
        if (is_prime(p)) return p;
    }
}
void print(const vector<u64>& a) {
    printf("%zu\n", a.size());
    for (u64 x : a) printf("%llu\n", x);
}
bool edge(int c) {
    vector<u64> a;
    switch (c) {
        case 1: for (u64 x = 1; x <= 10; ++x) a.push_back(x); break;
        case 2: a = {1}; break;
        case 3: for (u64 x = 1; x <= 100; ++x) a.push_back(x); break;
        case 4: a = {1ULL << 59, 450283905890997363ULL, 558545864083284007ULL, 10828567056280801ULL, 4295098369ULL,
                     1000006000009ULL, 999949000866995087ULL}; break;
        case 5: a = {561, 1105, 1729, 2047, 4033, 4681, 3215031751ULL, 2152302898747ULL, 3474749660383ULL, 341550071728321ULL}; break;
        case 6: for (u64 b : {325ULL, 9375ULL, 28178ULL, 450775ULL, 9780504ULL, 1795265022ULL})
                    for (u64 d = 0; d < 3; ++d) a.push_back(b - 1 + d);
                break;
        case 7: a = {614889782588491410ULL, 897612484786617600ULL}; break;
        case 8: a = {99999999999973ULL, 6 * 99999999999973ULL, 9973 * 99999999999973ULL}; break;
        case 9: a = {9999991ULL * 9999973ULL, 1000003ULL * 999983ULL, 3599}; break;
        case 10: a.assign(100, 4295098369ULL); break;
        default: return false;
    }
    print(a);
    return true;
}
int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<u64> a;
    const u64 LIM = 1000000000000000000ULL;
    if (mode == "max") {
        int shape = (int)(seed % 5);
        while (a.size() < 100) {
            if (shape == 0) a.push_back(rnd(1, LIM));
            else if (shape == 1) a.push_back(rand_prime(100000000, 1000000000) * rand_prime(100000000, 1000000000));
            else if (shape == 2) {
                if (a.size() % 2) a.push_back(rand_prime(LIM - 100000000000ULL, LIM));
                else { u64 p = rand_prime(900000000, 1000000000); a.push_back(p * p); }
            } else if (shape == 3) {
                u64 p = rand_prime(2, 1000), x = 1;
                while ((u128)x * p <= LIM) x *= p;
                if (rng() % 2) {  // or many small primes
                    x = 1;
                    for (;;) {
                        u64 q = rand_prime(2, 200);
                        if ((u128)x * q > LIM) break;
                        x *= q;
                    }
                }
                a.push_back(x);
            } else {
                u64 p = rand_prime(100000000, 500000000);
                u64 k = rng() % 2 ? 2 : 4, q = k * p - (k - 1);
                if (is_prime(q)) a.push_back(p * q);
            }
        }
    } else {
        int q = (int)rnd(1, 6);
        while ((int)a.size() < q) {
            int shape = (int)(rng() % 3);
            if (shape == 0) a.push_back(rnd(1, rng() % 2 ? 1000 : 1000000000000ULL));
            else if (shape == 1) a.push_back(rand_prime(2, 1000000) * rand_prime(2, 1000000));
            else {
                u64 p = rand_prime(2, 50), x = 1;
                for (int e = (int)rnd(1, 30); e-- && (u128)x * p <= 1000000000000ULL;) x *= p;
                a.push_back(x);
            }
        }
    }
    print(a);
}
