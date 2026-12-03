// Test generator for Library Checker Primitive Root: Q, then Q primes p (1 <= Q <= 100, 2 <= p <= 10^18).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  Q <= 6 random primes below 2000 (the brute force steps through the divisors of p - 1)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    Q = 100 primes up to 10^18; by seed % 4: random primes; safe primes p = 2q + 1 (only two
//          prime factors, one huge: the slowest Pollard rho); p = 223092870 x + 1 (p - 1 has the
//          nine smallest primes, the most prime divisors to test); NTT-style p = c * 2^k + 1
// Edge cases (all p <= 10^12, so the brute force can factor p - 1):
//   1. the first statement sample (2 3 5 7 11 13 17 19)
//   2. p = 2 alone (answer 1: the only nonzero residue)
//   3. p = 41: candidates 2, 3, 4, 5 rejected (3 only by q = 5), smallest root 6
//   4. the NTT primes 998244353, 167772161, 469762049 and 10^9 + 7
//   5. p = 892371481 = 223092870 * 4 + 1 (p - 1 divisible by 2, 3, 5, ..., 23; root 58)
//   6. safe prime 999999999959 = 2 * 499999999979 + 1 (p - 1 has a prime factor near 5 * 10^11)
//   7. 100 queries: every prime from 2 to 541
//   8. the prime below 10^6 with the largest least primitive root (760321, root 73)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef unsigned long long u64;

mt19937_64 rng;
u64 rnd(u64 lo, u64 hi) { return lo + rng() % (hi - lo + 1); }
u64 pw(u64 a, u64 e, u64 m) {
    u64 r = 1 % m;
    for (a %= m; e; e >>= 1, a = (unsigned __int128)a * a % m)
        if (e & 1) r = (unsigned __int128)r * a % m;
    return r;
}
bool is_prime(u64 n) {  // deterministic Miller-Rabin for 64-bit n
    if (n < 2) return false;
    for (u64 p : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37})
        if (n % p == 0) return n == p;
    u64 d = n - 1;
    int s = 0;
    while (d % 2 == 0) d /= 2, ++s;
    for (u64 a : {2, 325, 9375, 28178, 450775, 9780504, 1795265022}) {
        u64 x = pw(a % n, d, n);
        if (x == 0 || x == 1 || x == n - 1) continue;
        bool comp = true;
        for (int r = 1; r < s && comp; ++r) {
            x = (unsigned __int128)x * x % n;
            if (x == n - 1) comp = false;
        }
        if (comp) return false;
    }
    return true;
}
void print(const vector<u64>& ps) {
    printf("%zu\n", ps.size());
    for (u64 p : ps) printf("%llu\n", p);
}
bool edge(int c) {
    switch (c) {
        case 1: print({2, 3, 5, 7, 11, 13, 17, 19}); break;
        case 2: print({2}); break;
        case 3: print({41}); break;
        case 4: print({998244353, 167772161, 469762049, 1000000007}); break;
        case 5: print({892371481}); break;
        case 6: print({999999999959ULL}); break;
        case 7: {
            vector<u64> ps;
            for (u64 n = 2; ps.size() < 100; ++n)
                if (is_prime(n)) ps.push_back(n);
            print(ps);
            break;
        }
        case 8: print({760321}); break;
        default: return false;
    }
    return true;
}
int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<u64> ps;
    if (mode == "max") {
        const u64 LIM = 1000000000000000000ULL;
        int shape = (int)(seed % 4);
        while (ps.size() < 100) {
            u64 p;
            if (shape == 0) p = rnd(LIM / 2, LIM);
            else if (shape == 1) { u64 q = rnd(LIM / 4, LIM / 2 - 1); if (!is_prime(q)) continue; p = 2 * q + 1; }
            else if (shape == 2) p = 223092870ULL * rnd(1, LIM / 223092870ULL - 1) + 1;
            else { int k = (int)rnd(20, 50); p = (rnd(1, (LIM >> k) - 1) << k) + 1; }
            if (p <= LIM && is_prime(p)) ps.push_back(p);
        }
    } else {
        int q = (int)rnd(1, 6);
        while ((int)ps.size() < q) {
            u64 p = rnd(2, 2000);
            if (is_prime(p)) ps.push_back(p);
        }
    }
    print(ps);
}
