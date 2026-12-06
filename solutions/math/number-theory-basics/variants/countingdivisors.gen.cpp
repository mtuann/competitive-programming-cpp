// Test generator for CSES 1713 Counting Divisors (n <= 1e5 queries, 1 <= x <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines x.
//   small  n <= 8, x <= 60 (readable); one query in three is a prime power or a product of two primes
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 3: 0 random x, 1 every x = 720720 (240 divisors, the most below
//          1e6), 2 large primes and powers of two near 1e6
// Edge cases:
//   1. x = 1 (one divisor, empty factorization)
//   2. x = 2 and x = 3 (smallest primes)
//   3. x = 1e6 (the last cell of the table)
//   4. x = 999983 (largest prime below 1e6: the prime is left after no peel)
//   5. x = 524288 = 2^19 (longest peel of one prime)
//   6. x = 720720 and 510510 (most divisors; most distinct primes, 7)
//   7. x = 961 = 31^2 and 994009 = 997^2 (squares of primes: an odd number of divisors)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &xs) {
    cout << xs.size() << '\n';
    for (int x : xs) cout << x << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print({1}); return true;
        case 2: print({2, 3}); return true;
        case 3: print({1000000}); return true;
        case 4: print({999983}); return true;
        case 5: print({524288}); return true;
        case 6: print({720720, 510510}); return true;
        case 7: print({961, 994009}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const int primes[] = {2, 3, 5, 7, 11, 13};
    vector<int> xs;
    if (mode == "max") {
        int shape = seed % 3;
        const int big[] = {999983, 999979, 524288, 262144, 999961};
        for (int i = 0; i < 100000; ++i)
            xs.push_back(shape == 1 ? 720720 : shape == 2 ? big[rnd(0, 4)] : (int)rnd(1, 1000000));
    } else {
        int n = rnd(1, 8);
        for (int i = 0; i < n; ++i) {
            int kind = rnd(0, 2);
            if (kind == 0) {
                int p = primes[rnd(0, 2)], x = 1, e = rnd(1, 5);
                while (e-- && x * p <= 60) x *= p;
                xs.push_back(x);
            } else if (kind == 1) {
                xs.push_back(primes[rnd(0, 5)] * primes[rnd(0, 3)]);
            } else {
                xs.push_back(rnd(1, 60));
            }
        }
    }
    print(xs);
    return 0;
}
