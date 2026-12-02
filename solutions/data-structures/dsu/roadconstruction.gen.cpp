// Test generator for CSES 1676 Road Construction (2 <= n <= 1e5, m <= 2e5, every road joins two different cities).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", then m lines "a b".
//   small  n <= 8, m <= 12 (readable); repeated roads are allowed, as in the statement
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m = 2e5; shape by seed % 3: 0 random roads, 1 a path 1-2, 2-3, ... built in order and
//          then random roads (deep trees without union by size), 2 every road touches city 1 or repeats one
// Edge cases:
//   1. n = 2, one road: the smallest merge
//   2. the same road three times: only the first one merges
//   3. a star 1-2, 1-3, ..., 1-6: the largest component grows by one each day
//   4. a path built from the end, 5-6, 4-5, ..., 1-2
//   5. two trees of equal size merged by a road between two deep cities (the worked example, 1-based)
//   6. roads inside a component that is already connected (cycles): nothing changes
//   7. two small components merge while a bigger one stays the largest
//   8. n = 100000 cities and a single road: the count starts at n
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<pair<int, int>> &roads) {
    cout << n << ' ' << roads.size() << '\n';
    for (auto [a, b] : roads) cout << a << ' ' << b << '\n';
}

pair<int, int> randomRoad(int n) {
    int a = rnd(1, n), b = rnd(1, n - 1);
    if (b >= a) ++b;  // b != a
    return {a, b};
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, {{1, 2}}); return true;
        case 2: print(3, {{1, 2}, {2, 1}, {1, 2}}); return true;
        case 3: print(6, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}}); return true;
        case 4: print(6, {{5, 6}, {4, 5}, {3, 4}, {2, 3}, {1, 2}}); return true;
        case 5: print(9, {{1, 2}, {3, 4}, {1, 3}, {5, 6}, {7, 8}, {5, 7}, {4, 8}, {6, 2}, {9, 6}}); return true;
        case 6: print(4, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 1}, {2, 4}}); return true;
        case 7: print(7, {{1, 2}, {1, 3}, {1, 4}, {5, 6}, {6, 7}, {5, 7}}); return true;
        case 8: print(100000, {{99999, 100000}}); return true;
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
    vector<pair<int, int>> roads;
    if (mode == "max") {
        n = 100000;
        const int M = 200000;
        int shape = seed % 3;
        if (shape == 1)
            for (int i = 1; i < n; ++i) roads.push_back({i, i + 1});
        while ((int)roads.size() < M) {
            if (shape == 2) roads.push_back(rnd(0, 1) ? make_pair(1, (int)rnd(2, n)) : make_pair((int)rnd(2, n), 1));
            else roads.push_back(randomRoad(n));
        }
    } else {
        n = rnd(2, 8);
        int m = rnd(1, 12);
        for (int i = 0; i < m; ++i) roads.push_back(randomRoad(n));
    }
    print(n, roads);
    return 0;
}
