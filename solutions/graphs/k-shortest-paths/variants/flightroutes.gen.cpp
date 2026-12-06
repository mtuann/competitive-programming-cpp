// Test generator for CSES 1196 Flight Routes: "n m k", then m flights "a b c"; 2 <= n <= 10^5, 1 <= m <= 2 * 10^5,
// 1 <= c <= 10^9, 1 <= k <= 10, and at least k routes from 1 to n.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..6, m up to 10, c 1..5; a flight 1 -> n and a cycle through 1 are planted, so there are infinitely many
//          routes (the statement's promise holds for every k)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, m = 2 * 10^5, k = 10, by seed % 3: random flights plus a planted route; a chain 1 -> 2 -> ... -> n
//          with c = 10^9 (the cheapest price is about 10^14: int overflows) and back flights; a dense core of 300
//          cities with c in {1, 2} (ties) joined to 1 and n.
// Edge cases:
//   1. the statement sample (4 4 7)
//   2. n = 2, one flight 1 -> 2, k = 1
//   3. ten parallel flights 1 -> 2 with the same price, k = 10 (equal prices are different routes)
//   4. 1 -> 2 and 2 -> 1, k = 10: 1 3 5 ... 19 (routes pass n and come back)
//   5. a chain of 10^5 cities with c = 10^9 and one flight n -> 1: prices near 10^14 (overflow of int)
//   6. a dead-end city reachable from 1 (cannot reach n) next to the route
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + static_cast<long long>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

struct Ed {
    int a, b;
    long long c;
};

void print(int n, int k, const vector<Ed> &es) {
    printf("%d %d %d\n", n, static_cast<int>(es.size()), k);
    for (auto &e : es) printf("%d %d %lld\n", e.a, e.b, e.c);
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    const long long C = 1000000000;
    if (mode == "edge") {
        vector<Ed> es;
        switch (seed) {
            case 1: print(4, 3, {{1, 2, 1}, {1, 3, 3}, {2, 3, 2}, {2, 4, 6}, {3, 2, 8}, {3, 4, 1}}); break;
            case 2: print(2, 1, {{1, 2, 7}}); break;
            case 3:
                for (int i = 0; i < 10; ++i) es.push_back({1, 2, 4});
                print(2, 10, es);
                break;
            case 4: print(2, 10, {{1, 2, 1}, {2, 1, 1}}); break;
            case 5: {
                int n = 100000;
                for (int i = 1; i < n; ++i) es.push_back({i, i + 1, C});
                es.push_back({n, 1, C});
                print(n, 10, es);
                break;
            }
            case 6: print(4, 5, {{1, 2, 1}, {2, 4, 1}, {1, 3, 1}, {3, 3, 1}, {4, 1, 2}}); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        const int n = 100000, m = 200000, k = 10;
        vector<Ed> es;
        int shape = static_cast<int>(seed % 3);
        if (shape == 0) {
            vector<int> p(n - 2);
            iota(p.begin(), p.end(), 2);
            shuffle(p.begin(), p.end(), rng);
            int len = static_cast<int>(rnd(1, 2000));
            int prev = 1;
            for (int i = 0; i < len; ++i) es.push_back({prev, p[i], rnd(1, C)}), prev = p[i];
            es.push_back({prev, n, rnd(1, C)});
            es.push_back({n, 1, rnd(1, C)});
            while (static_cast<int>(es.size()) < m) es.push_back({static_cast<int>(rnd(1, n)), static_cast<int>(rnd(1, n)), rnd(1, C)});
        } else if (shape == 1) {
            for (int i = 1; i < n; ++i) es.push_back({i, i + 1, C});
            while (static_cast<int>(es.size()) < m) {
                int a = static_cast<int>(rnd(2, n));
                es.push_back({a, static_cast<int>(rnd(1, a - 1)), rnd(1, C)});
            }
        } else {
            const int core = 300;
            for (int i = 0; i < 50; ++i) es.push_back({1, static_cast<int>(rnd(2, core + 1)), rnd(1, 2)}), es.push_back({static_cast<int>(rnd(2, core + 1)), n, rnd(1, 2)});
            while (static_cast<int>(es.size()) < m) es.push_back({static_cast<int>(rnd(2, core + 1)), static_cast<int>(rnd(2, core + 1)), rnd(1, 2)});
        }
        shuffle(es.begin(), es.end(), rng);
        print(n, k, es);
        return 0;
    }
    int n = static_cast<int>(rnd(2, 6));
    int m = static_cast<int>(rnd(0, 8));
    vector<Ed> es;
    es.push_back({1, n, rnd(1, 5)});
    int x = static_cast<int>(rnd(1, n));
    es.push_back({x, 1, rnd(1, 5)});
    if (x != 1) es.push_back({1, x, rnd(1, 5)});
    for (int i = 0; i < m; ++i) es.push_back({static_cast<int>(rnd(1, n)), static_cast<int>(rnd(1, n)), rnd(1, 5)});
    shuffle(es.begin(), es.end(), rng);
    print(n, static_cast<int>(rnd(1, 10)), es);
}
