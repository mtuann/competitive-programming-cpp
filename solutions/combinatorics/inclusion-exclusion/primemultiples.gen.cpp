// Test generator for CSES Prime Multiples (1 <= n <= 1e18, 1 <= k <= 20, distinct primes 2 <= a_i <= n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n k" and the k primes.
//   small  n <= 300, k <= 6 distinct primes <= n
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e18 (or near), k = 20; shape by seed % 4: 0 the 20 smallest primes (most subsets count),
//          1 twenty primes near 1e9 (pair products near n: the overflow guard decides),
//          2 one prime near 1e18 plus small ones, 3 random primes below 1e6
// Edge cases (n <= 30030 for the scanning brute force, except 8-9 (checked by its __int128 sum)):
//   1. the sample 20 2 / 2 5 -> 12
//   2. n = 2, k = 1, a = 2 -> 1 (a_i = n)
//   3. n = 97, a = 97 (a single prime equal to n) -> 1
//   4. n = 100, the 20 smallest primes (most products exceed n)
//   5. n = 30030 = 2·3·5·7·11·13 with exactly those primes (a product equal to n)
//   6. n = 1000, twenty primes in (500, 1000): every pair product exceeds n
//   7. n = 30029 with 2..13 (a product one above n)
//   8. n = 1e18 with three primes near 1e9 (a pair product fits, a triple product overflows long long)
//   9. n = 1e18 - 1 with 2, 3 and the largest prime below 1e18
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

unsigned long long mulmod(unsigned long long a, unsigned long long b, unsigned long long m) { return (unsigned __int128)a * b % m; }
unsigned long long powmod(unsigned long long a, unsigned long long e, unsigned long long m) {
    unsigned long long r = 1;
    for (a %= m; e; e >>= 1, a = mulmod(a, a, m))
        if (e & 1) r = mulmod(r, a, m);
    return r;
}
bool is_prime(unsigned long long n) {   // deterministic Miller-Rabin for 64-bit n
    if (n < 2) return false;
    for (unsigned long long p : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37})
        if (n % p == 0) return n == p;
    unsigned long long d = n - 1;
    int s = 0;
    while (d % 2 == 0) d /= 2, ++s;
    for (unsigned long long a : {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37}) {
        unsigned long long x = powmod(a, d, n);
        if (x == 1 || x == n - 1) continue;
        bool comp = true;
        for (int i = 1; i < s && comp; ++i) {
            x = mulmod(x, x, n);
            if (x == n - 1) comp = false;
        }
        if (comp) return false;
    }
    return true;
}

void print(long long n, vector<long long> a) {
    shuffle(a.begin(), a.end(), rng);
    cout << n << ' ' << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

vector<long long> primes_in(long long lo, long long hi, int count) {   // the first `count` primes >= lo
    vector<long long> v;
    for (long long x = lo; x <= hi && (int)v.size() < count; ++x)
        if (is_prime(x)) v.push_back(x);
    return v;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    vector<long long> small20 = primes_in(2, 100, 20);
    if (mode == "edge") {
        switch (seed) {
            case 1: cout << "20 2\n2 5\n"; return 0;
            case 2: print(2, {2}); return 0;
            case 3: print(97, {97}); return 0;
            case 4: print(100, small20); return 0;
            case 5: print(30030, {2, 3, 5, 7, 11, 13}); return 0;
            case 6: print(1000, primes_in(501, 1000, 20)); return 0;
            case 7: print(30029, {2, 3, 5, 7, 11, 13}); return 0;
            case 8: print(1000000000000000000LL, primes_in(999999800, 1000000000, 3)); return 0;
            case 9: print(999999999999999999LL, {2, 3, 999999999999999989LL}); return 0;
        }
        return 3;
    }
    if (mode == "max") {
        const long long N = 1000000000000000000LL;
        int shape = seed % 4;
        if (shape == 0) print(N, small20);
        else if (shape == 1) print(N, primes_in(rnd(999000000, 999990000), 1000000000, 20));
        else if (shape == 2) {
            vector<long long> v = primes_in(N - 1000, N, 1);   // 999999999999999989
            for (long long p : primes_in(2, 100, 19)) v.push_back(p);
            print(N, v);
        } else {
            vector<long long> v;
            while (v.size() < 20) {
                long long x = rnd(2, 999999);
                if (is_prime(x) && find(v.begin(), v.end(), x) == v.end()) v.push_back(x);
            }
            print(rnd(N / 2, N), v);
        }
        return 0;
    }
    long long n = rnd(2, 300);
    vector<long long> pool = primes_in(2, n, 100);
    shuffle(pool.begin(), pool.end(), rng);
    int k = (int)rnd(1, min<long long>(6, pool.size()));
    pool.resize(k);
    print(n, pool);
    return 0;
}
