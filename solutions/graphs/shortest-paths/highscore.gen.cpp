// Test generator for CSES 1673 High Score (1 <= n <= 2500, 1 <= m <= 5000, one-way tunnels a b x with
// -1e9 <= x <= 1e9, room n reachable from room 1; self-loops and parallel tunnels are not excluded).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and m lines "a b x".
//   small  n <= 6, a path 1 -> ... -> n in random order plus random tunnels, x in -5..5 or +-1e9 (cycles of every sign)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2500, m = 5000; shape by seed % 3: 0 a path 1 -> ... -> n plus random tunnels with mostly negative
//          scores; 1 a route of 2 449 tunnels with x = 1e9 (score about 2.4e12) plus a positive cycle that cannot reach room n;
//          2 a positive cycle next to room 1 whose only way to room n is a 2 400-tunnel chain listed backwards (-1)
// Edge cases:
//   1. n = 1, a negative self-loop (answer 0: walk nowhere)
//   2. n = 1, a positive self-loop (-1)
//   3. a positive cycle reachable from room 1 that cannot reach room n (finite answer)
//   4. a positive cycle that reaches room n but cannot be reached from room 1 (finite answer)
//   5. a positive cycle on the way from 1 to n (-1)
//   6. a path of 7 tunnels with x = 1e9 (7e9 does not fit in int)
//   7. every tunnel negative (the answer is negative, not 0)
//   8. a zero-score cycle (finite answer)
//   9. a positive cycle at 2 - 3, then a costly chain 3 -> 4 -> ... -> 8 = n listed backwards, and a direct 1 -> 8 worth
//      100: after n - 1 rounds no edge into room n improves any more, yet room n is unbounded (-1); only spreading
//      the -infinity mark along the chain finds it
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
using T = tuple<int, int, long long>;

void print(int n, const vector<T> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b, x] : e) cout << a << ' ' << b << ' ' << x << '\n';
}

bool edge(int k) {
    const long long G = 1000000000;
    switch (k) {
        case 1: print(1, {{1, 1, -5}}); return true;
        case 2: print(1, {{1, 1, 3}}); return true;
        case 3: print(4, {{1, 4, 5}, {1, 2, 1}, {2, 3, 1}, {3, 2, 1}}); return true;
        case 4: print(4, {{1, 4, 5}, {2, 3, 1}, {3, 2, 1}, {3, 4, 1}}); return true;
        case 5: print(4, {{1, 2, -1}, {2, 3, 1}, {3, 2, 1}, {3, 4, -10}}); return true;
        case 6: print(8, {{1, 2, G}, {2, 3, G}, {3, 4, G}, {4, 5, G}, {5, 6, G}, {6, 7, G}, {7, 8, G}}); return true;
        case 7: print(3, {{1, 2, -4}, {2, 3, -4}, {1, 3, -9}}); return true;
        case 8: print(3, {{1, 2, 5}, {2, 1, -5}, {2, 3, 1}}); return true;
        case 9: print(8, {{1, 8, 100}, {7, 8, -1}, {6, 7, -1}, {5, 6, -1}, {4, 5, -1}, {3, 4, -1000}, {1, 2, -1}, {2, 3, 2}, {3, 2, -1}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<T> e;
    int n;
    const long long G = 1000000000;
    if (mode == "max") {
        n = 2500;
        const int M = 5000;
        int shape = seed % 3;
        if (shape == 0) {
            for (int v = 1; v < n; ++v) e.emplace_back(v, v + 1, rnd(-G, G));
            while ((int)e.size() < M) e.emplace_back(rnd(1, n), rnd(1, n), rnd(-G, G / 100));
        } else if (shape == 1) {
            // route 1 -> 2 -> ... -> 2449 -> n with x = 1e9; rooms 2450..2499 form a positive cycle entered from room 2
            // that has no way out (a dead end), so the answer stays finite
            for (int v = 1; v < 2449; ++v) e.emplace_back(v, v + 1, G);
            e.emplace_back(2449, n, G);
            for (int v = 2450; v < 2499; ++v) e.emplace_back(v, v + 1, G);
            e.emplace_back(2499, 2450, G);
            e.emplace_back(2, 2450, -G);
            while ((int)e.size() < M) {  // forward tunnels only: the route part stays acyclic
                int a = rnd(1, 2448), b = rnd(a + 1, 2449);
                e.emplace_back(a, b, -G);
            }
        } else {
            e.emplace_back(1, 2, 1);
            e.emplace_back(2, 3, 5);
            e.emplace_back(3, 2, -1);
            for (int v = n - 1; v >= 3; --v) e.emplace_back(v, v + 1, -G);  // listed backwards
            while ((int)e.size() < M) e.emplace_back(rnd(1, n), rnd(1, n), -G);
        }
        if (shape != 2) shuffle(e.begin(), e.end(), rng);
    } else {
        n = rnd(1, 6);
        long long maxx = rng() % 2 ? 5 : G;
        vector<int> mid;
        for (int v = 2; v < n; ++v)
            if (rng() % 2) mid.push_back(v);
        shuffle(mid.begin(), mid.end(), rng);
        int prev = 1;
        for (int v : mid) e.emplace_back(prev, v, rnd(-maxx, maxx)), prev = v;
        if (n > 1) e.emplace_back(prev, n, rnd(-maxx, maxx));
        int extra = rnd(0, 6);
        for (int i = 0; i < extra || e.empty(); ++i) e.emplace_back(rnd(1, n), rnd(1, n), rnd(-maxx, maxx));
        shuffle(e.begin(), e.end(), rng);
    }
    print(n, e);
    return 0;
}
