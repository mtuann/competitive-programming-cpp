// Test generator for AtCoder ABC116 C "Grand Garden" (1 <= N <= 100, 0 <= h_i <= 100).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then h_1..h_N.
//   small  N <= 5, h in [0, 3]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 100; heights by seed % 3: 0 random in [0, 100], 1 alternating 0 / 100, 2 all 100
//          (the brute force is not run on max inputs)
// Edge cases:
//   1. N = 1, h = 0 (0)
//   2. sample 1: 1 2 2 1 (2)
//   3. sample 2: 3 1 2 3 1 (5)
//   4. all zero (0)
//   5. a valley: 2 0 2 (4): the zero splits the ranges
//   6. increasing 1 2 3 (3)
//   7. decreasing 3 2 1 (3): one rise at flower 1, then only drops
//   8. the drop does not count: 3 1 3 (5)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &h) {
    cout << h.size() << '\n';
    for (size_t i = 0; i < h.size(); ++i) cout << h[i] << (i + 1 == h.size() ? '\n' : ' ');
}

bool edge(int k) {
    switch (k) {
        case 1: print({0}); return true;
        case 2: print({1, 2, 2, 1}); return true;
        case 3: print({3, 1, 2, 3, 1}); return true;
        case 4: print({0, 0, 0}); return true;
        case 5: print({2, 0, 2}); return true;
        case 6: print({1, 2, 3}); return true;
        case 7: print({3, 2, 1}); return true;
        case 8: print({3, 1, 3}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> h;
    if (mode == "max") {
        for (int i = 0; i < 100; ++i) {
            if (seed % 3 == 0) h.push_back((int)rnd(0, 100));
            else if (seed % 3 == 1) h.push_back(i % 2 ? 100 : 0);
            else h.push_back(100);
        }
        print(h);
        return 0;
    }
    int n = (int)rnd(1, 5);
    for (int i = 0; i < n; ++i) h.push_back((int)rnd(0, 3));
    print(h);
    return 0;
}
