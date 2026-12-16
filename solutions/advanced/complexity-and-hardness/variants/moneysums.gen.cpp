// Test generator for CSES 1745 Money Sums (1 <= n <= 100, 1 <= x_i <= 1000).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then x_1 .. x_n.
//   small  n = 1..12; values 1..5 (many repeated sums) or 1..1000
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100; shape by (seed - 1) % 3: 0 random values 1..1000, 1 every value 1000 (100 sums),
//          2 random values 990..1000 (total near 1e5, gaps between the sum blocks)
// Edge cases:
//   1. n = 1, x = 1 (answer 1 / 1)
//   2. n = 1, x = 1000
//   3. the CSES sample (answer 9 sums)
//   4. powers of two 1 .. 512 (every sum 1..1023)
//   5. 100 coins of value 1 (sums 1..100)
//   6. 100 coins of value 1000 (sums 1000, 2000, ..., 100000: the largest possible sum)
//   7. 2 2 2 (repeated coins give 2, 4, 6 only)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }

void print(const vector<int> &x) {
    cout << x.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
}

bool edge(int id) {
    switch (id) {
    case 1: print({1}); return true;
    case 2: print({1000}); return true;
    case 3: print({4, 2, 5, 2}); return true;
    case 4: print({1, 2, 4, 8, 16, 32, 64, 128, 256, 512}); return true;
    case 5: print(vector<int>(100, 1)); return true;
    case 6: print(vector<int>(100, 1000)); return true;
    case 7: print({2, 2, 2}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> x;
    if (mode == "max") {
        int shape = (int)((seed - 1) % 3);
        for (int i = 0; i < 100; ++i) x.push_back(shape == 0 ? rnd(1, 1000) : shape == 1 ? 1000 : rnd(990, 1000));
    } else {
        int n = rnd(1, 12), hi = rnd(0, 1) ? 5 : 1000;
        for (int i = 0; i < n; ++i) x.push_back(rnd(1, hi));
    }
    print(x);
    return 0;
}
