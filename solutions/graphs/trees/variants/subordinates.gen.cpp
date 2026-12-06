// Test generator for CSES 1674 Subordinates (1 <= n <= 2 * 10^5; boss of employees 2..n).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n - 1 bosses.
//   small  n <= 10, a random tree rooted at 1 with random labels (a boss may have a larger id)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 200 000; shape by seed % 4: 0 random tree, 1 a chain 1 -> 2 -> ... -> n (depth n - 1),
//          2 a star (everybody under 1), 3 a chain with decreasing ids 1 -> n -> n-1 -> ... -> 2
// Edge cases:
//   1. n = 1 (only the director: prints 0)
//   2. n = 2
//   3. a star: every employee directly under 1
//   4. a chain 1 -> 2 -> 3 -> 4 -> 5 -> 6
//   5. a chain with decreasing ids 1 -> 6 -> 5 -> 4 -> 3 -> 2 (a boss after its subordinate)
//   6. the CSES sample: 5 / 1 1 2 3
//   7. a caterpillar: a chain 1 -> 2 -> 3 -> 4 with two leaves under each chain vertex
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

void print(int n, const vector<int> &boss) {  // boss[2..n]
    cout << n << '\n';
    for (int i = 2; i <= n; ++i) cout << boss[i] << (i < n ? ' ' : '\n');
    if (n == 1) cout << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, {0, 0}); return true;
        case 2: print(2, {0, 0, 1}); return true;
        case 3: print(6, {0, 0, 1, 1, 1, 1, 1}); return true;
        case 4: print(6, {0, 0, 1, 2, 3, 4, 5}); return true;
        case 5: print(6, {0, 0, 3, 4, 5, 6, 1}); return true;
        case 6: print(5, {0, 0, 1, 1, 2, 3}); return true;
        case 7: print(12, {0, 0, 1, 2, 3, 1, 1, 2, 2, 3, 3, 4, 4}); return true;
    }
    return false;
}

// A random tree on labels 1..n rooted at 1: vertex k (in a random order, 1 first) gets a random earlier parent.
vector<int> random_tree(int n) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    shuffle(lab.begin() + 1, lab.end(), rng);
    vector<int> boss(n + 1, 0);
    for (int k = 1; k < n; ++k) boss[lab[k]] = lab[rnd(max(0, k - 3 - (int)rnd(0, k)), k - 1)];
    return boss;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 200000;
        vector<int> boss(n + 1, 0);
        int shape = seed % 4;
        if (shape == 0) boss = random_tree(n);
        for (int i = 2; i <= n; ++i) {
            if (shape == 1) boss[i] = i - 1;
            if (shape == 2) boss[i] = 1;
            if (shape == 3) boss[i] = (i == n ? 1 : i + 1);
        }
        print(n, boss);
        return 0;
    }
    int n = rnd(1, 10);
    print(n, random_tree(n));
    return 0;
}
