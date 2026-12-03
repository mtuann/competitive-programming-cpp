// Test generator for CSES 1139 Distinct Colors (1 <= n <= 2 * 10^5, 1 <= c_i <= 10^9, rooted at 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, the colors c_1..c_n, then n - 1 edges.
//   small  1 <= n <= 10, random tree with random labels (labels do not grow downwards), 1..n colors from a random
//          small range or near 10^9; small enough for the O(n^2) brute force
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2 * 10^5, shape by seed % 5: 0 random tree, colors up to 10^9; 1 a path from 1 with all colors
//          distinct (pouring the parent into the child would cost n^2 / 2); 2 a star centered at 1; 3 a caterpillar
//          (spine of n / 2 with a leaf on every spine vertex); 4 a complete binary tree with all colors distinct
//          (the most moves for small-to-large: about n log2 n / 2)
// Edge cases:
//   1. n = 1
//   2. the CSES sample
//   3. all colors equal (every answer 1)
//   4. all colors distinct (every answer = subtree size)
//   5. a path 1-2-...-6 with distinct colors (answers 6 5 4 3 2 1)
//   6. colors 10^9 and 1 (no array indexed by color)
//   7. edges listed child first, labels decreasing downwards (6 is the deepest vertex)
//   8. the worked example: twice a child's set is larger than its parent's (swap), duplicates across siblings
//   9. a star centered at 1 with two alternating colors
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

void print(const vector<long long>& c, const vector<pair<int, int>>& e) {
    cout << c.size() << '\n';
    for (size_t i = 0; i < c.size(); ++i) cout << c[i] << (i + 1 == c.size() ? '\n' : ' ');
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

// random tree with random labels (1 stays the root), edges in random order and orientation
vector<pair<int, int>> random_tree(int n) {
    vector<int> label(n + 1);
    iota(label.begin(), label.end(), 0);
    for (int i = n; i >= 3; --i) swap(label[i], label[rnd(2, i)]);
    vector<pair<int, int>> e;
    for (int i = 2; i <= n; ++i) {
        int p = rng() % 4 == 0 ? i - 1 : (int)rnd(1, i - 1);
        e.push_back(rng() % 2 ? make_pair(label[p], label[i]) : make_pair(label[i], label[p]));
    }
    for (int i = (int)e.size() - 1; i > 0; --i) swap(e[i], e[rnd(0, i)]);
    return e;
}

bool edge(int k) {
    switch (k) {
        case 1: print({7}, {}); return true;
        case 2: print({2, 3, 2, 2, 1}, {{1, 2}, {1, 3}, {3, 4}, {3, 5}}); return true;
        case 3: print({4, 4, 4, 4, 4, 4}, {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {3, 6}}); return true;
        case 4: print({1, 2, 3, 4, 5, 6, 7}, {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {3, 6}, {6, 7}}); return true;
        case 5: print({1, 2, 3, 4, 5, 6}, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}}); return true;
        case 6: print({1000000000, 1, 1000000000, 1, 1000000000}, {{1, 2}, {2, 3}, {1, 4}, {4, 5}}); return true;
        case 7: print({3, 1, 2, 3, 1, 2}, {{6, 5}, {5, 4}, {4, 1}, {3, 1}, {2, 3}}); return true;
        case 8: print({2, 2, 1, 3, 1, 1, 2, 3}, {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {4, 6}, {4, 7}, {3, 8}}); return true;
        case 9: print({1, 2, 1, 2, 1, 2, 1}, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}, {1, 7}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 200000;
        int shape = (int)(seed % 5);
        vector<long long> c(n);
        vector<pair<int, int>> e;
        for (int i = 0; i < n; ++i) c[i] = shape == 0 ? rnd(1, 1000000000) : shape == 2 || shape == 3 ? rnd(1, 1000) : i + 1;
        if (shape == 0) e = random_tree(n);
        else if (shape == 1) for (int i = 1; i < n; ++i) e.push_back({i, i + 1});
        else if (shape == 2) for (int i = 2; i <= n; ++i) e.push_back({1, i});
        else if (shape == 3) for (int i = 2; i <= n; ++i) e.push_back({i <= n / 2 ? i - 1 : i - n / 2, i});
        else for (int i = 2; i <= n; ++i) e.push_back({i / 2, i});
        print(c, e);
        return 0;
    }
    int n = (int)rnd(1, 10);
    long long lo = rng() % 4 == 0 ? 1000000000 - n : 1, k = rnd(1, n);
    vector<long long> c(n);
    for (auto& x : c) x = rnd(lo, lo + k - 1);
    print(c, random_tree(n));
    return 0;
}
