// Test generator for AtCoder ABC140 E Second Sum (2 <= N <= 1e5, P a permutation of 1..N).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then P_1 .. P_N.
//   small  N in [2, 9], a random permutation
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e5; shape by seed % 4: 0 random, 1 increasing, 2 decreasing, 3 "zigzag" 1, N, 2, N - 1, ...
//          (the answer reaches sum k^2 = about N^3 / 3 = 3.3e14 for the sorted shapes: long long)
// Edge cases:
//   1. N = 2, 1 2 (answer 1: the only range has second largest 1)
//   2. N = 2, 2 1 (answer 1)
//   3. N = 3, 2 3 1 (official sample 1, answer 5)
//   4. N = 5 increasing (official sample 2, answer 30)
//   5. N = 5 decreasing (answer 30 too, by symmetry)
//   6. the maximum in the middle: 1 2 5 3 4 (both sides of the larger value)
//   7. N = 8, 8 2 7 3 4 5 6 1 (official sample 3, answer 136)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;

void print(const vector<int> &p) {
    cout << p.size() << '\n';
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 == p.size() ? '\n' : ' ');
}

bool edge(int k) {
    switch (k) {
        case 1: print({1, 2}); return true;
        case 2: print({2, 1}); return true;
        case 3: print({2, 3, 1}); return true;
        case 4: print({1, 2, 3, 4, 5}); return true;
        case 5: print({5, 4, 3, 2, 1}); return true;
        case 6: print({1, 2, 5, 3, 4}); return true;
        case 7: print({8, 2, 7, 3, 4, 5, 6, 1}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n = mode == "max" ? 100000 : 2 + (int)(rng() % 8);
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    int shape = mode == "max" ? (int)(seed % 4) : 0;
    if (shape == 0) shuffle(p.begin(), p.end(), rng);
    else if (shape == 2) reverse(p.begin(), p.end());
    else if (shape == 3) {
        vector<int> z;
        for (int lo = 1, hi = n; lo <= hi; ++lo, --hi) {
            z.push_back(lo);
            if (lo != hi) z.push_back(hi);
        }
        p = z;
    }
    print(p);
    return 0;
}
