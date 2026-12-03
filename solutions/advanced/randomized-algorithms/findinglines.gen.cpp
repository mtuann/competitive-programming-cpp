// Test generator for Kattis Finding Lines (1 <= n <= 1e5, 20 <= p <= 100, 0 <= x, y <= 1e9, distinct points).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, p, then n points, in random order.
//   small  n <= 12 distinct points on the 5 x 5 grid 0..4 (many collinear triples), p in 20..100
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100000; shape by seed % 4, each a planted line through distinct lattice points plus random
//          points off that line:
//            0 p = 20, exactly need points on the line          -> possible (q = 0.04, the worst large case)
//            1 p = 20, need - 1 points on the line              -> impossible (every trial runs; slowest)
//            2 p random in 20..100, exactly need on the line    -> possible
//            3 p random in 20..100, need - 1 on the line        -> impossible
// Edge cases (all small enough for the O(n^3) brute force):
//   1. n = 1, p = 100: one point is on a line -> possible
//   2. n = 2, p = 100 -> possible
//   3. n = 3, p = 100 on the vertical line x = 5 (dx = 0: a slope division breaks) -> possible
//   4. n = 3, p = 100, a triangle -> impossible
//   5. the official sample 1 -> possible
//   6. the official sample 2 -> impossible
//   7. (0,0), (F43, F42), (F44, F43) (Fibonacci numbers up to 7e8), p = 100: cross = 1 (Cassini's identity) from
//      products near 3e17: int overflows, and doubles can round the difference to 0 -> impossible
//   8. (0,1e9), (1e9,0), (5e8,5e8), p = 100: collinear; the cross products are 1e18-sized (int overflows) -> possible
//   9. n = 10, p = 25, no three collinear: need = ceil(2.5) = 3 (floor gives 2) -> impossible
//  10. n = 10, p = 20, no three collinear: need = 2 -> possible
//  11. n = 15, p = 20: need = 3 and exactly one collinear triple (q = 6/210, the smallest hit chance) -> possible
//  12. n = 15, p = 20, no three collinear -> impossible
//  13. n = 6, p = 100: five on the horizontal line y = 0 and one off it -> impossible
//  14. n = 5, p = 100: all on the horizontal line y = 7 (dy = 0) -> possible
//  15. n = 7, p = 43: need = ceil(3.01) = 4, only three collinear -> impossible
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;
using ll = long long;
using P = pair<ll, ll>;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int p, vector<P> pts) {
    shuffle(pts.begin(), pts.end(), rng);
    cout << pts.size() << "\n" << p << "\n";
    for (auto [x, y] : pts) cout << x << " " << y << "\n";
}

vector<P> parabola(int from, int to) {                  // (x, x^2): no three collinear
    vector<P> v;
    for (ll x = from; x <= to; ++x) v.push_back({x, x * x});
    return v;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003 + 17);
    if (mode == "edge") {
        vector<P> v;
        int p = 100;
        switch (seed) {
            case 1: v = {{7, 3}}; break;
            case 2: v = {{0, 0}, {1000000000, 1000000000}}; break;
            case 3: v = {{5, 0}, {5, 9}, {5, 4}}; break;
            case 4: v = {{0, 0}, {4, 0}, {0, 3}}; break;
            case 5: p = 55, v = {{0, 0}, {10, 10}, {10, 0}, {0, 10}, {3, 3}}; break;
            case 6: p = 45, v = {{0, 0}, {10, 10}, {10, 0}, {0, 10}, {3, 4}}; break;
            case 7: v = {{0, 0}, {433494437, 267914296}, {701408733, 433494437}}; break;
            case 8: v = {{0, 1000000000}, {1000000000, 0}, {500000000, 500000000}}; break;
            case 9: p = 25, v = parabola(0, 9); break;
            case 10: p = 20, v = parabola(0, 9); break;
            case 11:
                p = 20, v = parabola(1, 12);
                for (ll y = 1; y <= 3; ++y) v.push_back({1000, y});
                break;
            case 12: p = 20, v = parabola(1, 15); break;
            case 13: v = {{0, 0}, {3, 0}, {8, 0}, {9, 0}, {20, 0}, {4, 1}}; break;
            case 14: v = {{1, 7}, {2, 7}, {30, 7}, {4, 7}, {1000000000, 7}}; break;
            case 15: p = 43, v = {{0, 0}, {2, 2}, {5, 5}, {0, 9}, {9, 0}, {1, 7}, {6, 2}}; break;
            default: return 3;
        }
        print(p, v);
        return 0;
    }
    if (mode == "max") {
        int n = 100000, shape = (int)(seed % 4);
        int p = shape <= 1 ? 20 : (int)rnd(20, 100);
        int need = (n * p + 99) / 100;
        int m = shape % 2 == 0 ? need : need - 1;
        ll dx = rnd(1, 1000000000LL / n - 1), dy = rnd(-(1000000000LL / n - 1), 1000000000LL / n - 1);
        ll x0 = rnd(0, 1000000000LL - (ll)m * dx);
        ll y0 = dy >= 0 ? rnd(0, 1000000000LL - (ll)m * dy) : rnd((ll)m * -dy, 1000000000LL);
        vector<P> v;
        set<P> used;
        for (ll k = 0; k < m; ++k) v.push_back({x0 + k * dx, y0 + k * dy}), used.insert(v.back());
        while ((int)v.size() < n) {
            P c = {rnd(0, 1000000000LL), rnd(0, 1000000000LL)};
            if (dx * (c.second - y0) - dy * (c.first - x0) == 0 || used.count(c)) continue;   // stay off the line
            used.insert(c), v.push_back(c);
        }
        print(p, v);
        return 0;
    }
    int n = (int)rnd(1, 12), p = (int)rnd(20, 100);
    vector<P> all;
    for (ll x = 0; x < 5; ++x)
        for (ll y = 0; y < 5; ++y) all.push_back({x, y});
    shuffle(all.begin(), all.end(), rng);
    all.resize(n);
    print(p, all);
    return 0;
}
