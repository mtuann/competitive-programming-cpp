// Test generator for CSES 1095 Exponentiation (1 <= n <= 2e5, 0 <= a, b <= 1e9, 0^0 = 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "a b".
//   small  n <= 6, a <= 30, b <= 40, zeros frequent
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 random up to 1e9, 1 all a = b = 1e9, 2 exponents 2^29 - 1
// Edge cases:
//   1. the CSES sample: 3 4, 2 8, 123 123
//   2. zeros: 0 0 (= 1 by convention), 0 5, 5 0
//   3. the largest values: 1000000000 1000000000
//   4. a = 1 with the largest b, and b = 1 (one bit)
//   5. b = 2^29 (one high bit) and b = 2^29 - 1 (all 29 low bits set)
//   6. a = 1e9, b = 2 (the first square is 1e18 before the reduction)
//   7. a = 2, b = 1e9
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<pair<long long, long long>> &v) {
    cout << v.size() << '\n';
    for (auto [a, b] : v) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print({{3, 4}, {2, 8}, {123, 123}}); return true;
        case 2: print({{0, 0}, {0, 5}, {5, 0}}); return true;
        case 3: print({{1000000000, 1000000000}}); return true;
        case 4: print({{1, 1000000000}, {7, 1}}); return true;
        case 5: print({{3, 536870912}, {3, 536870911}}); return true;
        case 6: print({{1000000000, 2}}); return true;
        case 7: print({{2, 1000000000}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<long long, long long>> v;
    if (mode == "max") {
        int shape = seed % 3;
        for (int i = 0; i < 200000; ++i) {
            if (shape == 0) v.push_back({rnd(0, 1000000000), rnd(0, 1000000000)});
            else if (shape == 1) v.push_back({1000000000, 1000000000});
            else v.push_back({rnd(2, 1000000000), 536870911});
        }
    } else {
        int n = rnd(1, 6);
        for (int i = 0; i < n; ++i) v.push_back({rnd(0, 3) == 0 ? 0 : rnd(0, 30), rnd(0, 3) == 0 ? 0 : rnd(0, 40)});
    }
    print(v);
    return 0;
}
