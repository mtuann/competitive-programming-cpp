// Test generator for Codeforces 1019D: 3 <= n <= 2000, 1 <= S <= 2e18, |x|, |y| <= 1e9, distinct, no three collinear.
// Prints "n S", then n lines "x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 8 in a box of half-width 2..8 (equal x, parallel pairs); S from a random triangle when its doubled area
//          is even (2 of 3 seeds), else a random small S
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2000, shape by seed % 4: 0 random in the full box, answer No; 1 the parabola y = x^2 (thousands of
//          parallel pairs), No; 2 random, S from a triangle of the input (Yes); 3 four clusters near the
//          corners of the box (direction cross products near 8e18), No
// Edge cases:
//   1. sample 1: the doubled area 12 is not 2S = 14
//   2. sample 2
//   3. S = 2e18: the largest possible triangle, 2S = 4e18
//   4. S = 2e18 with no such triangle; direction cross products reach 8e18 in absolute value
//   5. the doubled area is S, not 2S: No
//   6. n = 4 with two points on each of two vertical lines (equal x; one pair is given top first)
//   7. the third point is right of every base that is visited first (only the -2S search finds it at the first event)
//   8. the third point is the last one of the order (the far left end)
//   9. five points of a parabola with parallel pairs
//  10. doubled area 2S + 1 = 4e18 - 1 exists, 2S does not: a double cannot tell them apart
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
const ll B = 1000000000;

ll area2(const P &a, const P &b, const P &c) {
    ll t = (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first);
    return t < 0 ? -t : t;
}
void print(ll s, const vector<P> &v) {
    string out = to_string(v.size()) + ' ' + to_string(s) + '\n';
    for (auto &[x, y] : v) out += to_string(x) + ' ' + to_string(y) + '\n';
    cout << out;
}

bool edge(int c) {
    switch (c) {
        case 1: print(7, {{0, 0}, {3, 0}, {0, 4}}); return true;
        case 2: print(3, {{0, 0}, {2, 0}, {1, 2}, {1, 3}}); return true;
        case 3: print(2 * B * B, {{5, 7}, {-B, B}, {B, -B}, {-B, -B}}); return true;
        case 4: print(2 * B * B, {{-B, -B}, {B, B - 1}, {-B, B}, {B - 1, -B}, {1, 2}}); return true;
        case 5: print(6, {{0, 0}, {3, 0}, {0, 2}}); return true;
        case 6: print(4, {{1, 5}, {1, 0}, {3, 1}, {3, 4}}); return true;
        case 7: print(3, {{0, 3}, {1, 0}, {3, 0}}); return true;
        case 8: print(12, {{0, 6}, {2, 1}, {3, 3}, {4, 6}, {6, 3}}); return true;
        case 9: print(8, {{-2, 4}, {-1, 1}, {0, 0}, {1, 1}, {2, 4}}); return true;
        case 10: print(2 * B * B - 1, {{-B, -B}, {B, -B + 1}, {-B + 1, B}, {3, 5}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> v;
    set<P> used;
    if (mode == "max") {
        const int n = 2000;
        int shape = seed % 4;
        while ((int)v.size() < n) {
            P q;
            int i = v.size();
            if (shape == 1) q = {i - n / 2, (ll)(i - n / 2) * (i - n / 2)};
            else if (shape == 3) q = {(i & 1 ? 1 : -1) * (B - rnd(0, 1000000)), (i & 2 ? 1 : -1) * (B - rnd(0, 30000000))};
            else q = {rnd(-B, B), rnd(-B, B)};
            if (used.insert(q).second) v.push_back(q);
        }
        ll s = shape == 1 ? 1999999999999999999LL : rnd(1, 1000);
        while (shape == 2) {
            ll t = area2(v[rnd(0, n - 1)], v[rnd(0, n - 1)], v[rnd(0, n - 1)]);
            if (t > 0 && t % 2 == 0) {
                s = t / 2;
                break;
            }
        }
        shuffle(v.begin(), v.end(), rng);
        print(s, v);
        return 0;
    }
    ll r = rnd(2, 8);
    int n = rnd(3, 8);
    for (int tries = 0; (int)v.size() < n && (tries < 500 || v.size() < 3); ++tries) {
        P q = {rnd(-r, r), rnd(-r, r)};
        bool ok = !used.count(q);
        for (size_t a = 0; a < v.size() && ok; ++a)
            for (size_t b = a + 1; b < v.size() && ok; ++b) ok = area2(v[a], v[b], q) != 0;
        if (ok) v.push_back(q), used.insert(q);
    }
    shuffle(v.begin(), v.end(), rng);
    ll t = area2(v[0], v[1], v[2]);
    print(seed % 3 && t % 2 == 0 ? t / 2 : rnd(1, r * r), v);
    return 0;
}
