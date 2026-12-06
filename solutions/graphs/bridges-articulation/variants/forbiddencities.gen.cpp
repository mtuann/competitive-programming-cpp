// Test generator for CSES 1705 Forbidden Cities (1 <= n <= 1e5, 1 <= m <= 2e5, 1 <= q <= 1e5, connected;
// roads are not promised to be distinct, so parallel roads appear in some tests; no self-loops).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m q", m roads "a b", q queries "a b c".
//   small  n <= 8: a random spanning tree plus 0..5 random extra roads (parallel ones allowed), labels
//          shuffled; 30 random queries (a = b and c in {a, b} happen often)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m = 2e5, q = 1e5; shape by seed % 4: 0 random tree + random roads (few cut cities),
//          1 one long path (every inner city is cut, LCA depth 2e5), 2 a chain of cycles joined at shared
//          cities (many blocks), 3 a random tree plus 1000 extra roads (many cut cities)
// Edge cases:
//   1. n = 2, the road 1 - 2 (m >= 1 needs two cities), all 8 queries over {1, 2}^3
//   2. the sample with every query (a, b, c) over 1..5
//   3. a path 1 - 2 - 3 - 4 - 5: every inner city on the way blocks (all 125 queries)
//   4. a bowtie 1-2-3, 3-4-5: city 3 separates the triangles, but not 1 from 2 (all queries)
//   5. the page's 8-city example (all 512 queries)
//   6. a cycle of 6 cities: never NO unless c is an endpoint (all queries)
//   7. two parallel roads 1 - 2 plus 2 - 3: city 2 blocks 1 from 3 (all queries)
//   8. a star centered at 1 (all queries)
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

void printAll(int n, const vector<pair<int, int>> &e) {  // every query (a, b, c)
    cout << n << ' ' << e.size() << ' ' << n * n * n << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
    for (int a = 1; a <= n; ++a)
        for (int b = 1; b <= n; ++b)
            for (int c = 1; c <= n; ++c) cout << a << ' ' << b << ' ' << c << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: printAll(2, {{1, 2}}); return true;
        case 2: printAll(5, {{1, 2}, {1, 3}, {2, 3}, {2, 4}, {3, 4}, {4, 5}}); return true;
        case 3: printAll(5, {{1, 2}, {2, 3}, {3, 4}, {4, 5}}); return true;
        case 4: printAll(5, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 3}}); return true;
        case 5: printAll(8, {{1, 3}, {3, 5}, {5, 1}, {3, 2}, {2, 6}, {6, 8}, {8, 2}, {5, 4}, {4, 7}}); return true;
        case 6: printAll(6, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}, {6, 1}}); return true;
        case 7: printAll(3, {{1, 2}, {2, 1}, {2, 3}}); return true;
        case 8: printAll(5, {{1, 2}, {1, 3}, {1, 4}, {1, 5}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    bool big = mode == "max";
    int n = big ? 100000 : (int)rnd(2, 8);
    int shape = big ? seed % 4 : 0;
    int q = big ? 100000 : 30;
    vector<pair<int, int>> e;
    if (shape == 1) {
        for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
    } else if (shape == 2) {
        int v = 1;  // cycles v .. v+len-1 that share their last city with the next cycle
        while (v < n) {
            int len = (int)min<long long>(rnd(3, 10), n - v + 1);
            for (int i = 0; i + 1 < len; ++i) e.push_back({v + i, v + i + 1});
            if (len >= 3) e.push_back({v + len - 1, v});
            v += len - 1;
        }
    } else {
        for (int v = 2; v <= n; ++v) e.push_back({(int)rnd(1, v - 1), v});
    }
    long long want = big ? (shape == 3 ? (long long)e.size() + 1000 : 200000) : (long long)e.size() + rnd(0, 5);
    while ((long long)e.size() < want) {
        int a = rnd(1, n), b = rnd(1, n);
        if (a != b) e.push_back({a, b});
    }
    vector<int> p(n + 1);
    for (int i = 0; i <= n; ++i) p[i] = i;
    shuffle(p.begin() + 1, p.end(), rng);
    for (auto &[a, b] : e) {
        a = p[a], b = p[b];
        if (rng() % 2) swap(a, b);
    }
    shuffle(e.begin(), e.end(), rng);
    cout << n << ' ' << e.size() << ' ' << q << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
    for (int i = 0; i < q; ++i) {
        int a = rnd(1, n), b = rnd(1, n), c = rnd(1, n);
        if (!big && rng() % 5 == 0) b = a;
        cout << a << ' ' << b << ' ' << c << '\n';
    }
    return 0;
}
