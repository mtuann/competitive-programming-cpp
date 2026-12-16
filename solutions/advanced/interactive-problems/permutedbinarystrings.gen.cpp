// Test generator for CSES 3228 Permuted Binary Strings, an interactive problem: 1 <= n <= 1000.
// It prints a test for permutedbinarystrings.interactor.cpp, not the solution's input: n, then the hidden
// permutation a_1 .. a_n.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n in 1..20, a random permutation
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000; by seed % 3: random, identity, reversed
// Edge cases:
//   1. the statement's example: n = 3, a = 1 3 2
//   2. n = 1          3. n = 2, a = 2 1
//   4. n = 512 = 2^9 (9 queries), random     5. n = 513 (10 queries), random
//   6. n = 1000, identity                    7. n = 1000, reversed
//   8. n = 1000, a random permutation
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;

void print(const vector<int> &a) {
    printf("%d\n", (int)a.size());
    for (size_t i = 0; i < a.size(); ++i) printf("%d%c", a[i], i + 1 == a.size() ? '\n' : ' ');
}

vector<int> perm(int n, int kind) {  // kind 0 random, 1 identity, 2 reversed
    vector<int> a(n);
    iota(a.begin(), a.end(), 1);
    if (kind == 0) shuffle(a.begin(), a.end(), rng);
    if (kind == 2) reverse(a.begin(), a.end());
    return a;
}

bool edge(int k) {
    switch (k) {
        case 1: print({1, 3, 2}); break;
        case 2: print({1}); break;
        case 3: print({2, 1}); break;
        case 4: print(perm(512, 0)); break;
        case 5: print(perm(513, 0)); break;
        case 6: print(perm(1000, 1)); break;
        case 7: print(perm(1000, 2)); break;
        case 8: print(perm(1000, 0)); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        print(perm(1000, (int)(seed % 3)));
        return 0;
    }
    print(perm(1 + (int)(rng() % 20), 0));
    return 0;
}
