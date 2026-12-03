// Test generator for Library Checker Primality Test (Q <= 1e5, 1 <= N <= 1e18).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints Q, then Q lines N.
//   small  Q = 1..10, N from one of: [1, 100], [1, 1e6], [1, 1e12], Carmichael numbers, p * q with p, q < 1e6
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    Q = 1e5, shape by seed % 4: 0 random N in [1, 1e18], 1 primes near 1e18 (slowest: all 12 bases run),
//          2 composites p * (2p - 1) near 1e18 (strong liars for about 1/4 of the bases), 3 the strong pseudoprimes below
// Edge cases (each small enough for trial division):
//   1. N = 1, 2, 3, 4 and the sample (1 2 3 4 998244353 1e18)
//   2. the bases themselves and their neighbours: 2..41
//   3. smallest strong pseudoprimes to the first k prime bases (2047, 1373653, 25326001, 3215031751, 2152302898747,
//      3474749660383, 341550071728321, 3825123056546413051) and 4759123141 (fools {2, 7, 61})
//   4. Carmichael numbers 561 ... 252601 (fool the Fermat test)
//   5. squares of primes and prime powers: 9, 25, 49, 121, 1018081 (1009^2), 999966000289 (999983^2), 2^59
//   6. products of two primes near 1e6 and primes near 1e12: 999999999989, 1000000000039
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;
using u64 = unsigned long long;
using u128 = unsigned __int128;

mt19937_64 rng;
u64 rnd(u64 lo, u64 hi) { return lo + rng() % (hi - lo + 1); }

u64 mul_mod(u64 a, u64 b, u64 m) { return (u64)((u128)a * b % m); }
u64 pow_mod(u64 a, u64 e, u64 m) {
    u64 r = 1 % m;
    for (a %= m; e; e >>= 1, a = mul_mod(a, a, m))
        if (e & 1) r = mul_mod(r, a, m);
    return r;
}
bool prime(u64 n) {  // the generator's own Miller-Rabin, used only to build max inputs
    if (n < 2) return false;
    for (u64 p : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37})
        if (n % p == 0) return n == p;
    u64 d = n - 1;
    int s = 0;
    while (!(d & 1)) d >>= 1, ++s;
    for (u64 a : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
        u64 x = pow_mod(a, d, n);
        if (x == 1 || x == n - 1) continue;
        bool ok = false;
        for (int r = 1; r < s && !ok; ++r) ok = (x = mul_mod(x, x, n)) == n - 1;
        if (!ok) return false;
    }
    return true;
}
bool small_prime(u64 n) {
    if (n < 2) return false;
    for (u64 i = 2; i * i <= n; ++i)
        if (n % i == 0) return false;
    return true;
}

const vector<u64> SPSP = {2047, 1373653, 25326001, 3215031751ULL, 2152302898747ULL, 3474749660383ULL,
                          341550071728321ULL, 3825123056546413051ULL, 4759123141ULL};
const vector<u64> CARMICHAEL = {561, 1105, 1729, 2465, 2821, 6601, 8911, 10585, 15841, 29341, 41041, 252601};

void out(const vector<u64>& v) {
    string o = to_string(v.size()) + "\n";
    for (u64 x : v) o += to_string(x) + "\n";
    cout << o;
}

bool edge(int k) {
    vector<u64> v;
    switch (k) {
        case 1: v = {1, 2, 3, 4, 998244353, 1000000000000000000ULL}; break;
        case 2: for (u64 n = 2; n <= 41; ++n) v.push_back(n); break;
        case 3: v = SPSP; break;
        case 4: v = CARMICHAEL; break;
        case 5: v = {9, 25, 49, 121, 1018081, 999966000289ULL, 1ULL << 59}; break;
        case 6: v = {999983ULL * 999979ULL, 1000003ULL * 999983ULL, 999999999989ULL, 1000000000039ULL}; break;
        default: return false;
    }
    out(v);
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<u64> v;
    if (mode == "max") {
        const u64 MAXN = 1000000000000000000ULL;
        int shape = (int)(seed % 4);
        for (int i = 0; i < 100000; ++i) {
            if (shape == 0) v.push_back(rnd(1, MAXN));
            else if (shape == 1) {
                u64 n;
                do n = rnd(MAXN - 1000000000000ULL, MAXN) | 1; while (!prime(n));
                v.push_back(n);
            } else if (shape == 2) {
                u64 p, q;
                do {
                    p = rnd(600000000, 707106781);
                    q = 2 * p - 1;
                } while (!prime(p) || !prime(q));
                v.push_back(p * q);
            } else {
                v.push_back(i % 2 ? SPSP[rng() % SPSP.size()] : CARMICHAEL[rng() % CARMICHAEL.size()]);
            }
        }
        out(v);
        return 0;
    }
    int q = (int)rnd(1, 10);
    for (int i = 0; i < q; ++i) {
        int kind = (int)rnd(0, 4);
        if (kind == 0) v.push_back(rnd(1, 100));
        else if (kind == 1) v.push_back(rnd(1, 1000000));
        else if (kind == 2) v.push_back(rnd(1, 1000000000000ULL));
        else if (kind == 3) v.push_back(CARMICHAEL[rng() % CARMICHAEL.size()]);
        else {
            u64 p, r;
            do p = rnd(2, 1000000); while (!small_prime(p));
            do r = rnd(2, 1000000); while (!small_prime(r));
            v.push_back(p * r);
        }
    }
    out(v);
    return 0;
}
