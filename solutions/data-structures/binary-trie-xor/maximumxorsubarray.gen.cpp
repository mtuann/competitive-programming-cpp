// Test generator for CSES 1655 Maximum Xor Subarray (1 <= n <= 2e5, 0 <= x <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n = 1..12, values 0..15 (4 bits: many equal prefix xors and ties)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 random values up to 1e9, 1 all values 1e9, 2 powers of two
// Edge cases:
//   1. n = 1, x = 0 (answer 0)          2. n = 1, x = 1e9
//   3. all zeros (answer 0)             4. all equal values (answer the value: odd-length subarrays)
//   5. the best subarray starts at l = 1 (needs pref[0] = 0 in the trie): 1 2 4 (answer 7)
//   6. powers of two 1 2 4 8 16 (answer 31, the whole array)
//   7. the best is one element in the middle: 3 1000000000 3
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    string out = to_string(a.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print({0}); return true;
        case 2: print({1000000000}); return true;
        case 3: print({0, 0, 0, 0}); return true;
        case 4: print({6, 6, 6, 6, 6}); return true;
        case 5: print({1, 2, 4}); return true;
        case 6: print({1, 2, 4, 8, 16}); return true;
        case 7: print({3, 1000000000, 3}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 200000;
        vector<long long> a(N);
        int shape = (int)(seed % 3);
        for (auto &x : a) x = shape == 0 ? rnd(0, 1000000000) : shape == 1 ? 1000000000 : (1LL << rnd(0, 29));
        print(a);
        return 0;
    }
    vector<long long> a(rnd(1, 12));
    for (auto &x : a) x = rnd(0, 15);
    print(a);
    return 0;
}
