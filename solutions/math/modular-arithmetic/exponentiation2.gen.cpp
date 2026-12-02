// Test generator for CSES 1712 Exponentiation II (1 <= n <= 1e5, 0 <= a, b, c <= 1e9, 0^0 = 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "a b c".
//   small  n <= 6, a, b <= 20, c <= 6, zeros frequent (the brute force iterates c times)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5 random values up to 1e9 (the brute force cannot follow; checks speed only)
// Edge cases:
//   1. the CSES sample: 3 7 1, 15 2 2, 3 4 5
//   2. zeros: 0 0 0, 0 0 5, 0 5 0, 5 0 0, 5 0 3, 0 3 2
//   3. b^c above the modulus: 2 2 30 (reducing the exponent modulo p instead of p - 1 fails)
//   4. ones: 1 1000000000 7, 9 1 50
//   5. the largest a and b with c = 60
//   6. a huge exponent 2^60: 3 2 60
//   7. a = 1e9 with b = c = 0 (a^1)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct T { long long a, b, c; };

void print(const vector<T> &v) {
    cout << v.size() << '\n';
    for (auto t : v) cout << t.a << ' ' << t.b << ' ' << t.c << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print({{3, 7, 1}, {15, 2, 2}, {3, 4, 5}}); return true;
        case 2: print({{0, 0, 0}, {0, 0, 5}, {0, 5, 0}, {5, 0, 0}, {5, 0, 3}, {0, 3, 2}}); return true;
        case 3: print({{2, 2, 30}}); return true;
        case 4: print({{1, 1000000000, 7}, {9, 1, 50}}); return true;
        case 5: print({{1000000000, 1000000000, 60}}); return true;
        case 6: print({{3, 2, 60}}); return true;
        case 7: print({{1000000000, 0, 0}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<T> v;
    if (mode == "max") {
        for (int i = 0; i < 100000; ++i) v.push_back({rnd(0, 1000000000), rnd(0, 1000000000), rnd(0, 1000000000)});
    } else {
        int n = rnd(1, 6);
        auto pick = [](long long hi) { return rnd(0, 3) == 0 ? 0 : rnd(0, hi); };
        for (int i = 0; i < n; ++i) v.push_back({pick(20), pick(20), pick(6)});
    }
    print(v);
    return 0;
}
