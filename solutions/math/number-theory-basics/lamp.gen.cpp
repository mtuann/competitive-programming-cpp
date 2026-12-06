// Test generator for VNOJ LAMP (n <= 1000 buttons, pairwise coprime (so distinct) p_i <= 1e9, pressed in order).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then p_1 .. p_n one per line (as in the statement).
//   small  n <= 5 distinct pairwise coprime values from {1, 2, 3, 4, 5, 7, 8, 9, 11, 13, 25, 27}, product <= 2e5
//          (so the brute force can simulate one period)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000; shape by seed % 3: 0 the largest primes below 1e9, 1 the same with a 1 in the
//          middle, 2 primes below 1e9 in increasing order
// Edge cases:
//   1. n = 1, p = 1 (every lamp gets color 1: 1/1)
//   2. n = 1, p = 2
//   3. p = 1 pressed last: every earlier color has density 0
//   4. p = 1 pressed first, then 2 and 3
//   5. p = 1 pressed in the middle (5, 1, 7)
//   6. coprime composite values 4, 9, 25 (the formula needs coprime, not prime)
//   7. a 4-digit prime between small ones (2, 9973, 3): a big denominator 59838
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &p) {
    cout << p.size() << '\n';
    for (long long v : p) cout << v << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print({1}); return true;
        case 2: print({2}); return true;
        case 3: print({2, 3, 1}); return true;
        case 4: print({1, 2, 3}); return true;
        case 5: print({5, 1, 7}); return true;
        case 6: print({4, 9, 25}); return true;
        case 7: print({2, 9973, 3}); return true;
    }
    return false;
}

bool is_prime(long long x) {
    if (x < 2) return false;
    for (long long d = 2; d * d <= x; ++d)
        if (x % d == 0) return false;
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> p;
    if (mode == "max") {
        int shape = seed % 3;
        for (long long x = 1000000000; (int)p.size() < 1000; --x)
            if (is_prime(x)) p.push_back(x);
        if (shape == 1) p[500] = 1;
        if (shape == 2) {
            vector<long long> q(p.rbegin(), p.rend());
            p = q;
        }
        if (shape == 0) shuffle(p.begin(), p.end(), rng);
    } else {
        const long long pool[] = {1, 2, 3, 4, 5, 7, 8, 9, 11, 13, 25, 27};
        int n = rnd(1, 5);
        long long prod = 1;
        for (int tries = 0; tries < 100 && (int)p.size() < n; ++tries) {
            long long v = pool[rnd(0, 11)];
            bool ok = prod * v <= 200000;
            for (long long q : p) ok = ok && q != v && gcd(q, v) == 1;
            if (ok) {
                p.push_back(v);
                prod *= v;
            }
        }
    }
    print(p);
    return 0;
}
