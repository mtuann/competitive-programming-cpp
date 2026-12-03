// Test generator for CSES School Dance (1 <= n, m <= 500, 1 <= k <= 1000, pairs "a b" with 1 <= a <= n, 1 <= b <= m).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m k, then k pairs.
//   small  1 <= n, m <= 7, 1 <= k <= 14 random pairs (repeats allowed: the statement does not forbid them)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 500, k = 1000; shape by seed % 4: 0 random, 1 staircase (boy i likes girl i - 1 first, then girl i:
//          long failed searches), 2 a dense 31 x 32 block plus random pairs, 3 every pair goes to girls 1..100 (answer <= 100)
// Edge cases:
//   1. n = m = k = 1 (answer 1)
//   2. one boy who likes all 5 girls (answer 1)
//   3. five boys who all like girl 1 only (answer 1)
//   4. the sample (answer 2)
//   5. the page's worked example: the third search re-routes boy 2, boy 4 fails (answer 3)
//   6. a repeated pair 1 1 twice and 2 1 (answer 1)
//   7. a chain where every boy's first girl is taken: boy i likes girl i + 1 first, then girl i, boy 4 only girl 4 (answer 4)
//   8. isolated people: n = m = 5, one pair 3 4 (answer 1)
//   9. complete bipartite 3 x 4 (answer 3)
//  10. Hall violation: boys 1..3 like only girls 1 and 2, boy 4 likes girl 3 (answer 3)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, int m, const vector<pair<int, int>> &e) {
    cout << n << ' ' << m << ' ' << e.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, 1, {{1, 1}}); return true;
        case 2: print(1, 5, {{1, 1}, {1, 2}, {1, 3}, {1, 4}, {1, 5}}); return true;
        case 3: print(5, 1, {{1, 1}, {2, 1}, {3, 1}, {4, 1}, {5, 1}}); return true;
        case 4: print(3, 2, {{1, 1}, {1, 2}, {2, 1}, {3, 1}}); return true;
        case 5: print(4, 4, {{1, 4}, {2, 4}, {2, 3}, {2, 2}, {3, 3}, {3, 1}, {4, 4}}); return true;
        case 6: print(2, 1, {{1, 1}, {1, 1}, {2, 1}}); return true;
        case 7: print(4, 4, {{1, 2}, {1, 1}, {2, 3}, {2, 2}, {3, 4}, {3, 3}, {4, 4}}); return true;
        case 8: print(5, 5, {{3, 4}}); return true;
        case 9: {
            vector<pair<int, int>> e;
            for (int a = 1; a <= 3; ++a)
                for (int b = 1; b <= 4; ++b) e.push_back({a, b});
            print(3, 4, e);
            return true;
        }
        case 10: print(4, 3, {{1, 1}, {1, 2}, {2, 1}, {2, 2}, {3, 1}, {3, 2}, {4, 3}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 500, m = 500, k = 1000, shape = seed % 4;
        vector<pair<int, int>> e;
        if (shape == 1) {
            for (int i = 1; i <= n; ++i) {
                if (i > 1) e.push_back({i, i - 1});
                e.push_back({i, i});
            }
        }
        if (shape == 2) {
            for (int a = 1; a <= 31; ++a)
                for (int b = 1; b <= 32; ++b) e.push_back({a, b});
            shuffle(e.begin(), e.end(), rng);
        }
        while ((int)e.size() < k) e.push_back({(int)rnd(1, n), (int)rnd(1, shape == 3 ? 100 : m)});
        e.resize(k);
        print(n, m, e);
        return 0;
    }
    int n = rnd(1, 7), m = rnd(1, 7), k = rnd(1, 14);
    vector<pair<int, int>> e;
    for (int i = 0; i < k; ++i) e.push_back({(int)rnd(1, n), (int)rnd(1, m)});
    print(n, m, e);
    return 0;
}
