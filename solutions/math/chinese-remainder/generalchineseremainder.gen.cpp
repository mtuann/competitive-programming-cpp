// Test generator for Kattis General Chinese Remainder (T <= 1000 lines "a n b m", 1 <= n, m <= 1e9,
// 0 <= a < n, 0 <= b < m).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "T" and T lines.
//   small  1..8 cases, n, m <= 40, often sharing a factor (half of them consistent by construction)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 1000; shape by seed % 3: 0 random n, m up to 1e9, 1 n, m near 1e9 sharing a large gcd,
//          2 the largest prime below 1e9 against 999999929 (prime) or a nearby number (lcm ≈ 1e18)
// Edge cases (each small enough on one side for the brute force, which is O(min(n, m))):
//   1. the Kattis sample (no solution / equal moduli / 489234 2002000)
//   2. n = m = 1, and n = 1 with m = 7 (the empty condition)
//   3. equal moduli: same residue (answer a) and different residue (no solution)
//   4. one modulus divides the other: consistent and inconsistent
//   5. coprime moduli, the textbook case: 2 3 3 5 -> 8 15
//   6. gcd > 1, consistent, residues at the top end: a = n - 1, b = m - 1
//   7. one modulus 1e9 and the other small (lcm near 1e12; products near 1e18 need no __int128 here)
//   8. a = b = 0 (answer 0)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Case { long long a, n, b, m; };

void print(const vector<Case>& v) {
    cout << v.size() << '\n';
    for (auto c : v) cout << c.a << ' ' << c.n << ' ' << c.b << ' ' << c.m << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print({{10000, 23000, 9000, 23000}, {10000, 23000, 10000, 23000}, {1234, 2000, 746, 2002}}); return true;
        case 2: print({{0, 1, 0, 1}, {0, 1, 5, 7}, {5, 7, 0, 1}}); return true;
        case 3: print({{4, 9, 4, 9}, {4, 9, 5, 9}}); return true;
        case 4: print({{3, 4, 7, 12}, {3, 4, 6, 12}, {7, 12, 3, 4}}); return true;
        case 5: print({{2, 3, 3, 5}, {3, 5, 2, 3}}); return true;
        case 6: print({{5, 6, 9, 10}, {11, 12, 17, 18}}); return true;
        case 7: print({{999999999, 1000000000, 3, 7}, {123456789, 1000000000, 1, 4}, {123456789, 1000000000, 2, 4}}); return true;
        case 8: print({{0, 6, 0, 10}, {0, 1000000000, 0, 999}}); return true;
    }
    return false;
}

bool is_prime(long long x) {
    if (x < 2) return false;
    for (long long d = 2; d * d <= x; ++d)
        if (x % d == 0) return false;
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Case> v;
    if (mode == "max") {
        int shape = seed % 3;
        long long p = 999999937, q = 999999929;  // primes; p·q ≈ 1e18
        if (shape == 2) {
            for (long long x = 999999000; x < 1000000000; ++x)
                if (is_prime(x)) p = x;  // the largest prime below 1e9
        }
        for (int i = 0; i < 1000; ++i) {
            long long n, m;
            if (shape == 0) n = rnd(1, 1000000000), m = rnd(1, 1000000000);
            else if (shape == 1) {
                long long g = rnd(1000000, 100000000);
                n = g * rnd(1, 1000000000 / g), m = g * rnd(1, 1000000000 / g);
            } else n = p, m = (i % 2 ? q : p - 2 * rnd(1, 40));
            long long x = rnd(0, 1000000000000000000LL);
            long long a = x % n, b = (i % 3 == 0) ? rnd(0, m - 1) : x % m;
            v.push_back({a, n, b, m});
        }
    } else {
        int t = (int)rnd(1, 8);
        for (int i = 0; i < t; ++i) {
            long long g = rnd(1, 6);
            long long n = g * rnd(1, 40 / g), m = g * rnd(1, 40 / g);
            long long x = rnd(0, 2000);
            long long a = x % n, b = rnd(0, 1) ? x % m : rnd(0, m - 1);
            v.push_back({a, n, b, m});
        }
    }
    print(v);
    return 0;
}
