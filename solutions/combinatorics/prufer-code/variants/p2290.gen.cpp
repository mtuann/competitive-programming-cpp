// Test generator for Luogu P2290 [HNOI2004] (1 <= n <= 150; the answer, when the degrees are possible, is at most 10^17).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then d_1..d_n.
//   small  1 <= n <= 7 (the brute force tries every edge set); degrees with the right sum half of the time
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 150; shape by seed % 4: 0 a star (answer 1), 1 one hub plus random extra degree, kept at most
//          10^17 by a log-gamma test, 2 a correct sum with one degree 0 (answer 0), 3 sum one too large (answer 0)
// Edge cases:
//   1. n = 1, d = 0 (the single vertex: 1 tree)
//   2. n = 1, d = 1 (impossible: 0)
//   3. n = 2, d = 1 1 (1 tree)
//   4. n = 2, d = 2 0 (right sum, a degree 0: 0)
//   5. the Luogu sample: 4 / 2 1 2 1 (2 trees)
//   6. n = 3, d = 1 1 1 (sum too small: 0)
//   7. n = 5, d = 2 2 2 1 1 (paths with fixed inner vertices: 3!/1 = 6)
//   8. n = 7, d = 3 3 1 1 1 1 2 (5!/(2! 2! 1!) = 30)
//   9. n = 6, d = 3 0 3 1 1 2 (sum right, a 0 among them: 0)
// Larger exact answers (n = 20 and n = 150, beyond the brute force) are in p2290.tests/2..4, computed with
// Python's exact integers.
#include <cmath>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int>& d) {
    cout << d.size() << '\n';
    for (size_t i = 0; i < d.size(); ++i) cout << d[i] << (i + 1 < d.size() ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print({0}); return true;
        case 2: print({1}); return true;
        case 3: print({1, 1}); return true;
        case 4: print({2, 0}); return true;
        case 5: print({2, 1, 2, 1}); return true;
        case 6: print({1, 1, 1}); return true;
        case 7: print({2, 2, 2, 1, 1}); return true;
        case 8: print({3, 3, 1, 1, 1, 1, 2}); return true;
        case 9: print({3, 0, 3, 1, 1, 2}); return true;
    }
    return false;
}

// degrees with sum 2n - 2 and all >= 1: n - 2 extra units, `spread` of them on random vertices, the rest on one hub
vector<int> lumpy(int n, int spread) {
    vector<int> d(n, 1);
    int hub = (int)rnd(0, n - 1);
    for (int i = 0; i < spread; ++i) ++d[rnd(0, n - 1)];
    d[hub] += n - 2 - spread;
    return d;
}

double log10_count(const vector<int>& d) {
    double s = lgamma((double)d.size() - 1);  // log (n - 2)!
    for (int x : d) s -= lgamma((double)x);   // log (d - 1)!
    return s / log(10.0);
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 150, shape = seed % 4;
        vector<int> d;
        if (shape == 0) d = lumpy(n, 0);
        if (shape == 1)
            do d = lumpy(n, (int)rnd(1, 12));
            while (log10_count(d) > 16.9);
        if (shape == 2) {
            d = lumpy(n, 5);
            int z = (int)rnd(0, n - 1), w = (z + 1) % n;
            d[w] += d[z], d[z] = 0;  // same sum, one degree 0
        }
        if (shape == 3) d = lumpy(n, 3), ++d[rnd(0, n - 1)];
        print(d);
        return 0;
    }
    int n = (int)rnd(1, 7);
    vector<int> d;
    if (n >= 2 && rng() % 2) {
        d = lumpy(n, (int)rnd(0, n - 2));
    } else {
        d.resize(n);
        for (int& x : d) x = (int)rnd(0, 3);
    }
    print(d);
    return 0;
}
