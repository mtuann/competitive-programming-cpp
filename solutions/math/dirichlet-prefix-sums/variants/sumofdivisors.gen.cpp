// Test generator for CSES 1082 (Sum of Divisors): one integer n with 1 <= n <= 10^12.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  a random n up to 20000 (the brute force sieves every sigma(k))
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n at the real limit, by seed % 5: 10^12; 10^12 - 1; a random n in [9 * 10^11, 10^12];
//          a perfect square near 10^12; a prime near 10^12
// Edge cases (all small enough for the O(n log n) brute force):
//   1. n = 1 (the answer is sigma(1) = 1)
//   2. n = 2
//   3. n = 5 (the statement sample, answer 21)
//   4. n = 4 (a perfect square: the middle block is a single d)
//   5. n = 6 (two blocks meet exactly at sqrt(n))
//   6. n = 99 (just below the square 100)
//   7. n = 100 (a perfect square)
//   8. n = 101 (just above a square)
//   9. n = 999983 (a prime near the brute force's limit)
//  10. n = 1000000 (the largest n the brute force still handles)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>

using namespace std;

typedef long long ll;

mt19937_64 rng;

ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

bool is_prime(ll n) {
    if (n < 2) return false;
    for (ll d = 2; d * d <= n; ++d)
        if (n % d == 0) return false;
    return true;
}

bool edge(int c) {
    ll n;
    switch (c) {
        case 1: n = 1; break;
        case 2: n = 2; break;
        case 3: n = 5; break;
        case 4: n = 4; break;
        case 5: n = 6; break;
        case 6: n = 99; break;
        case 7: n = 100; break;
        case 8: n = 101; break;
        case 9: n = 999983; break;
        case 10: n = 1000000; break;
        default: return false;
    }
    printf("%lld\n", n);
    return true;
}

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);

    if (mode == "edge") return edge((int)seed) ? 0 : 3;

    const ll LIM = 1000000000000LL;
    ll n;
    if (mode == "max") {
        int shape = (int)(seed % 5);
        if (shape == 0) {
            n = LIM;
        } else if (shape == 1) {
            n = LIM - 1;
        } else if (shape == 2) {
            n = rnd(900000000000LL, LIM);
        } else if (shape == 3) {
            ll root = rnd(900000, 1000000);
            n = root * root;
        } else {
            n = LIM;
            while (!is_prime(n)) --n;  // the largest prime at most 10^12
        }
    } else {
        n = rnd(1, 20000);
    }
    printf("%lld\n", n);
    return 0;
}
