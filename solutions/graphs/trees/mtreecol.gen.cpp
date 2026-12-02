// Test generator for VNOJ MTREECOL / POJ 2054 Color a Tree (1 <= n <= 1000, 1 <= C_i <= 1000).
// Input: several test cases "n root", the n weights, n - 1 lines "u v" (u is the parent of v), then "0 0".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1 to 3 test cases, n <= 9, random labels and root, weights 1..10 (many ties)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    3 test cases of n = 1000, weights up to 1000; shape by seed % 3: 0 random tree,
//          1 a chain (one order only), 2 a star around the root
// Edge cases:
//   1. n = 1
//   2. the POJ sample: answer 33
//   3. a chain whose heavy node is at the bottom (the heavy node cannot be pulled up)
//   4. a star with distinct weights (sort the leaves by weight, largest first)
//   5. a light child hiding a heavy grandchild (beats "heaviest available node first")
//   6. all weights equal
//   7. maximal weights 1000 on a chain of 15 (largest small answer)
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

// par[v] for v = 1..n (0 for the root), weights w[1..n].
void print_case(int n, int root, const vector<int> &w, const vector<int> &par) {
    cout << n << ' ' << root << '\n';
    for (int i = 1; i <= n; ++i) cout << w[i] << (i < n ? ' ' : '\n');
    for (int v = 1; v <= n; ++v)
        if (v != root) cout << par[v] << ' ' << v << '\n';
}

void random_case(int n, int maxw, int shape) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    shuffle(lab.begin(), lab.end(), rng);
    vector<int> par(n + 1, 0), w(n + 1);
    for (int k = 1; k < n; ++k) {
        int p = shape == 1 ? k - 1 : shape == 2 ? 0 : (int)rnd(0, k - 1);
        par[lab[k]] = lab[p];
    }
    for (int i = 1; i <= n; ++i) w[i] = rnd(1, maxw);
    print_case(n, lab[0], w, par);
}

bool edge(int c) {
    switch (c) {
        case 1: print_case(1, 1, {0, 7}, {0, 0}); break;
        case 2: print_case(5, 1, {0, 1, 2, 1, 2, 4}, {0, 0, 1, 1, 2, 3}); break;
        case 3: print_case(4, 1, {0, 1, 1, 1, 9}, {0, 0, 1, 2, 3}); break;
        case 4: print_case(5, 1, {0, 1, 3, 9, 2, 5}, {0, 0, 1, 1, 1, 1}); break;
        case 5: print_case(4, 1, {0, 1, 1, 2, 100}, {0, 0, 1, 1, 2}); break;
        case 6: print_case(6, 2, {0, 5, 5, 5, 5, 5, 5}, {0, 2, 0, 2, 1, 1, 4}); break;
        case 7: {
            vector<int> w(16, 1000), par(16, 0);
            for (int v = 2; v <= 15; ++v) par[v] = v - 1;
            print_case(15, 1, w, par);
            break;
        }
        default: return false;
    }
    cout << "0 0\n";
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        for (int t = 0; t < 3; ++t) random_case(1000, 1000, seed % 3);
    } else {
        int tests = rnd(1, 3);
        for (int t = 0; t < tests; ++t) random_case(rnd(1, 9), 10, 0);
    }
    cout << "0 0\n";
    return 0;
}
