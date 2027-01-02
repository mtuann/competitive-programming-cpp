// Test generator for Luogu P4479: 1 <= n <= 1e5, |x|, |y| <= 1e8, distinct points, 1 <= k <= number of pairs with
// different x (so at least two different x).
// Prints "n k", then n lines "x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 8, coordinates in [-r, r] with r <= 5 (equal x, equal slopes, collinear points), random k
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, shape by seed % 4: 0 random, middle k; 1 random, k = 1; 2 random, the smallest slope;
//          3 few different x (1000) in a box of 1000, middle k
// Edge cases:
//   1. the official sample
//   2. n = 2, slope 2e8 (the largest)
//   3. n = 2, slope -2e8 (the smallest)
//   4. slope -3/2: the floor is -2, not -1
//   5. a vertical pair that must not be counted, k = the last slope
//   6. all points on one line of slope 1: equal slopes
//   7. slope exactly 0, both orders of input
//   8. slope -1/199999999: floor -1
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <map>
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
const ll B = 100000000;

void print(ll k, const vector<P> &v) {
    string out = to_string(v.size()) + ' ' + to_string(k) + '\n';
    for (auto &[x, y] : v) out += to_string(x) + ' ' + to_string(y) + '\n';
    cout << out;
}
ll slopes(const vector<P> &v) {
    map<ll, ll> c;
    for (auto &q : v) ++c[q.first];
    ll n = v.size(), m = n * (n - 1) / 2;
    for (auto &[x, t] : c) m -= t * (t - 1) / 2;
    return m;
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, {{-1, -1}, {2, 1}, {3, 3}, {1, 4}}); return true;
        case 2: print(1, {{4, -B}, {5, B}}); return true;
        case 3: print(1, {{-7, B}, {-6, -B}}); return true;
        case 4: print(1, {{2, -3}, {0, 0}}); return true;
        case 5: print(2, {{0, 0}, {0, 5}, {1, 1}}); return true;
        case 6: print(4, {{0, 0}, {1, 1}, {2, 2}, {5, 5}}); return true;
        case 7: print(1, {{9, 4}, {-9, 4}}); return true;
        case 8: print(1, {{-B, 0}, {B - 1, -1}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    bool big = mode == "max";
    int n = big ? 100000 : rnd(2, 8);
    ll r = big ? (seed % 4 == 3 ? 500 : B) : rnd(1, 5);
    n = min<ll>(n, (2 * r + 1) * (2 * r + 1));
    vector<P> v;
    do {
        set<P> used;
        v.clear();
        while ((int)v.size() < n) {
            P q = {rnd(-r, r), rnd(-r, r)};
            if (used.insert(q).second) v.push_back(q);
        }
    } while (slopes(v) == 0);
    ll m = slopes(v);
    print(!big ? rnd(1, m) : seed % 4 == 1 ? 1 : seed % 4 == 2 ? m : m / 2, v);
    return 0;
}
