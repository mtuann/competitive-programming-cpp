// Test generator for CSES 1671 Shortest Routes I (1 <= n <= 1e5, 1 <= m <= 2e5, one-way flights a b c,
// 1 <= c <= 1e9, every city reachable from city 1; self-loops and parallel flights are allowed).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and m lines "a b c".
//   small  n <= 8, a random arborescence from city 1 (so every city is reachable) plus random extra flights,
//          weights 1..9 or 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m = 2e5; shape by seed % 3: 0 random; 1 a path 1 -> 2 -> ... -> n of length-1e9 flights
//          (answers up to about 1e14) plus heavy shortcuts; 2 "hub": city X is improved 49 999 times and has
//          99 998 outgoing flights (a missing stale check rescans them each time)
// Edge cases:
//   1. n = 1, one self-loop 1 -> 1 (answer 0)
//   2. n = 2, one flight of length 1e9
//   3. a path of 7 flights of length 1e9 (7e9 does not fit in int)
//   4. three parallel flights 1 -> 2 (9, 3, 7): the shortest counts
//   5. 1 -> 2 (10), 1 -> 3 (1), 3 -> 2 (1): the first offer for city 2 is not final (a stale heap entry)
//   6. 1 -> 2 (100) and 2 -> 1 (1): one-way flights (an undirected reading gives 1 for city 2)
//   7. a path 1 -> ... -> 8 listed in reverse order
//   8. 1 -> 5 (100) against the cheap detour 1 -> 2 -> 3 -> 4 -> 5 (1 each)
//   9. every flight has length 1 (BFS would do), with cycles back to city 1
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using F = tuple<int, int, long long>;

void print(int n, const vector<F> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b, c] : e) cout << a << ' ' << b << ' ' << c << '\n';
}

bool edge(int k) {
    const long long G = 1000000000;
    switch (k) {
        case 1: print(1, {{1, 1, 5}}); return true;
        case 2: print(2, {{1, 2, G}}); return true;
        case 3: print(8, {{1, 2, G}, {2, 3, G}, {3, 4, G}, {4, 5, G}, {5, 6, G}, {6, 7, G}, {7, 8, G}}); return true;
        case 4: print(2, {{1, 2, 9}, {1, 2, 3}, {1, 2, 7}}); return true;
        case 5: print(3, {{1, 2, 10}, {1, 3, 1}, {3, 2, 1}}); return true;
        case 6: print(2, {{1, 2, 100}, {2, 1, 1}}); return true;
        case 7: print(8, {{7, 8, 2}, {6, 7, 2}, {5, 6, 2}, {4, 5, 2}, {3, 4, 2}, {2, 3, 2}, {1, 2, 2}}); return true;
        case 8: print(5, {{1, 5, 100}, {1, 2, 1}, {2, 3, 1}, {3, 4, 1}, {4, 5, 1}}); return true;
        case 9: print(5, {{1, 2, 1}, {2, 3, 1}, {3, 1, 1}, {3, 4, 1}, {4, 5, 1}, {5, 1, 1}, {1, 4, 1}}); return true;
    }
    return false;
}

// Flights p -> v for v = 2..n with p < v in a random order of the cities: every city is reachable from 1.
void arborescence(int n, long long maxc, vector<F> &e) {
    vector<int> order(n);
    for (int i = 0; i < n; ++i) order[i] = i + 1;
    shuffle(order.begin() + 1, order.end(), rng);
    for (int i = 1; i < n; ++i) e.emplace_back(order[rnd(0, i - 1)], order[i], rnd(1, maxc));
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<F> e;
    int n;
    if (mode == "max") {
        n = 100000;
        const int M = 200000;
        int shape = seed % 3;
        if (shape == 0) {
            arborescence(n, 1000000000, e);
            while ((int)e.size() < M) e.emplace_back(rnd(1, n), rnd(1, n), rnd(1, 1000000000));
        } else if (shape == 1) {
            for (int v = 1; v < n; ++v) e.emplace_back(v, v + 1, 1000000000);
            while ((int)e.size() < M) {
                int a = rnd(1, n), b = rnd(1, n);
                e.emplace_back(a, b, 1000000000LL);  // random extra flights, also of length 1e9
            }
        } else {
            const int k = 49999, X = k + 2;
            for (int i = 1; i <= k; ++i) {
                e.emplace_back(1, i + 1, i);                // reach a_i = i + 1 at distance i
                e.emplace_back(i + 1, X, 2LL * k - 2LL * i + 1);  // X at 2k - i + 1: better for every later a_i
            }
            for (int v = 2; v <= n; ++v)
                if (v != X) e.emplace_back(X, v, rnd(1, 1000000000));
        }
        shuffle(e.begin(), e.end(), rng);
    } else {
        n = rnd(1, 8);
        long long maxc = rng() % 2 ? 9 : 1000000000;
        arborescence(n, maxc, e);
        int extra = rnd(0, 10);
        for (int i = 0; i < extra || e.empty(); ++i) e.emplace_back(rnd(1, n), rnd(1, n), rnd(1, maxc));
        shuffle(e.begin(), e.end(), rng);
    }
    print(n, e);
    return 0;
}
