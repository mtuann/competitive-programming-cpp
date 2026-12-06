// Test generator for CSES 1666 Building Roads (1 <= n <= 1e5, 1 <= m <= 2e5, no self-loops, no repeated pairs).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and m lines "a b".
//   small  n <= 8, a random simple graph with 1..n edges (CSES has m >= 1), so often several components
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m = 2e5; shape by seed % 3: 0 random graph, 1 a path 1 - 2 - ... - n plus random extra
//          edges (already connected, answer 0), 2 edges only inside blocks of 2 cities (50 000 components)
// Edge cases:
//   1. n = 2, the road 1 - 2 (answer 0)
//   2. n = 5 and one road 4 - 5 (cities 1, 2, 3 isolated: answer 3)
//   3. the CSES sample: 4 cities, roads 1 - 2 and 3 - 4 (answer 1)
//   4. a cycle 1 - 2 - 3 - 1 and an isolated city 4 (a component with a cycle)
//   5. two components whose smallest cities are not 1 (cities 3 - 4 and 2 - 5, city 1 alone)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<pair<int, int>> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, {{1, 2}}); return true;
        case 2: print(5, {{4, 5}}); return true;
        case 3: print(4, {{1, 2}, {3, 4}}); return true;
        case 4: print(4, {{1, 2}, {2, 3}, {3, 1}}); return true;
        case 5: print(5, {{3, 4}, {5, 2}}); return true;
    }
    return false;
}

void randomEdges(set<pair<int, int>> &used, vector<pair<int, int>> &e, int lo, int hi, long long want) {
    long long tries = 0;
    while ((long long)e.size() < want && tries++ < want * 20) {
        int a = rnd(lo, hi), b = rnd(lo, hi);
        if (a == b) continue;
        if (used.insert({min(a, b), max(a, b)}).second) e.push_back({a, b});
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    set<pair<int, int>> used;
    vector<pair<int, int>> e;
    int n;
    if (mode == "max") {
        n = 100000;
        const int M = 200000;
        int shape = seed % 3;
        if (shape == 1)
            for (int v = 1; v < n; ++v) used.insert({v, v + 1}), e.push_back({v, v + 1});
        if (shape == 2) {
            for (int v = 1; v + 1 <= n; v += 2) used.insert({v, v + 1}), e.push_back({v, v + 1});
        } else {
            randomEdges(used, e, 1, n, M);
        }
        shuffle(e.begin(), e.end(), rng);
    } else {
        n = rnd(2, 8);
        randomEdges(used, e, 1, n, rnd(1, n));
    }
    print(n, e);
    return 0;
}
