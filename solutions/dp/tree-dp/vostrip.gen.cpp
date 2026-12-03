// Test generator for VNOJ VOSTRIP (tree on n <= 10^6 islands, edge counts 0 <= w <= 10^12).
// Input: n, then n - 1 lines "u v w".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 7, counts 0..3, random tree shape and labels
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^6, counts up to 10^12; shape by seed % 3: 0 random tree, 1 a star (the centre's
//          incident sum is 10^18: needs 64-bit), 2 a path
// Edge cases (small enough for the brute force):
//   1. n = 1 (no bridges, answer 0)
//   2. n = 2, one bridge used 3 times
//   3. every count 0
//   4. a star where one edge dominates (2 * max > sum)
//   5. a star with equal counts and an odd sum
//   6. a path with alternating counts 3 1 3 1 3 1
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct E { int u, v; long long w; };

void print(int n, vector<E> es, bool shuffle_labels) {
    vector<int> label(n + 1);
    for (int i = 0; i <= n; ++i) label[i] = i;
    if (shuffle_labels)
        for (int i = n; i > 1; --i) swap(label[i], label[rnd(1, i)]);
    string out = to_string(n) + "\n";
    for (auto &e : es) {
        int a = label[e.u], b = label[e.v];
        if (rng() & 1) swap(a, b);
        out += to_string(a) + ' ' + to_string(b) + ' ' + to_string(e.w) + '\n';
    }
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print(1, {}, false); return true;
        case 2: print(2, {{1, 2, 3}}, false); return true;
        case 3: print(5, {{1, 2, 0}, {2, 3, 0}, {2, 4, 0}, {4, 5, 0}}, false); return true;
        case 4: print(5, {{1, 2, 3}, {1, 3, 1}, {1, 4, 0}, {1, 5, 1}}, false); return true;
        case 5: print(4, {{1, 2, 3}, {1, 3, 3}, {1, 4, 3}}, false); return true;
        case 6: print(7, {{1, 2, 3}, {2, 3, 1}, {3, 4, 3}, {4, 5, 1}, {5, 6, 3}, {6, 7, 1}}, false); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n;
    long long maxw;
    int shape;
    if (mode == "max") {
        n = 1000000, maxw = 1000000000000LL, shape = seed % 3;
    } else {
        n = rnd(1, 7), maxw = 3, shape = 0;
    }
    vector<E> es;
    es.reserve(n);
    for (int v = 2; v <= n; ++v) {
        int p = shape == 1 ? 1 : shape == 2 ? v - 1 : (int)rnd(max(1, v - 50), v - 1);
        if (mode != "max") p = rnd(1, v - 1);
        long long w = shape == 1 ? maxw - rnd(0, 3) : rnd(0, maxw);
        es.push_back({p, v, w});
    }
    for (int i = (int)es.size() - 1; i > 0; --i) swap(es[i], es[rnd(0, i)]);
    print(n, es, true);
    return 0;
}
