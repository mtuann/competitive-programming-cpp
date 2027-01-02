// Test generator for Codeforces 1284E: 5 <= n <= 2500, |x|, |y| <= 1e9, distinct, no three collinear.
// Prints n, then n lines "x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 9 in a box of half-width 4..10 (equal x, parallel pairs)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2500, shape by seed % 3: 0 random in the full box; 1 the parabola y = x^2 (convex position: answer 0);
//          2 four clusters near the corners of the box
// Edge cases:
//   1-3. the three official samples
//   4. five points in convex position: 0
//   5. a square and a point inside it: 1
//   6. a triangle with two points inside: each is enclosed by the other four, 2
//   7. the corners of the box with two points inside (coordinates 1e9)
//   8. two vertical pairs (equal x; one is given top first) and one point between them
//   9. two directions from (0, 0) that differ by a cross product of 1: atan2 in double calls them equal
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

void print(const vector<P> &v) {
    string out = to_string(v.size()) + '\n';
    for (auto &[x, y] : v) out += to_string(x) + ' ' + to_string(y) + '\n';
    cout << out;
}

bool edge(int c) {
    switch (c) {
        case 1: print({{-1, 0}, {1, 0}, {-10, -1}, {10, -1}, {0, 3}}); return true;
        case 2: print({{0, 1}, {1, 2}, {2, 2}, {1, 3}, {0, -1}, {-1, -2}, {-2, -2}, {-1, -3}}); return true;
        case 3:
            print({{588634631, 265299215}, {-257682751, 342279997}, {527377039, 82412729}, {145077145, 702473706},
                   {276067232, 912883502}, {822614418, -514698233}, {280281434, -41461635}, {65985059, -827653144},
                   {188538640, 592896147}, {-857422304, -529223472}});
            return true;
        case 4: print({{-2, 4}, {-1, 1}, {0, 0}, {1, 1}, {2, 4}}); return true;
        case 5: print({{0, 0}, {10, 0}, {10, 10}, {0, 10}, {4, 3}}); return true;
        case 6: print({{0, 0}, {20, 0}, {0, 20}, {5, 4}, {7, 8}}); return true;
        case 7: print({{-B, -B}, {B, -B}, {B, B}, {-B, B}, {1, 3}, {-5, 2}}); return true;
        case 9: print({{0, 0}, {B - 2, B - 1}, {B - 1, B}, {-B, 5}, {-B + 1, 1}, {7, B}}); return true;
        case 8: print({{0, 9}, {0, 0}, {6, 1}, {6, 7}, {3, 3}}); return true;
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
        const int n = 2500;
        for (int i = 0; (int)v.size() < n; ++i) {
            P q = {rnd(-B, B), rnd(-B, B)};
            if (seed % 3 == 1) q = {i - n / 2, (ll)(i - n / 2) * (i - n / 2)};
            if (seed % 3 == 2) q = {(i & 1 ? 1 : -1) * (B - rnd(0, 30000000)), (i & 2 ? 1 : -1) * (B - rnd(0, 30000000))};
            if (used.insert(q).second) v.push_back(q);
        }
    } else {
        ll r = rnd(4, 10);
        int n = rnd(5, 9);
        for (int tries = 0; (int)v.size() < n && (tries < 1000 || v.size() < 5); ++tries) {
            P q = {rnd(-r, r), rnd(-r, r)};
            bool ok = !used.count(q);
            for (size_t a = 0; a < v.size() && ok; ++a)
                for (size_t b = a + 1; b < v.size() && ok; ++b)
                    ok = (v[b].first - v[a].first) * (q.second - v[a].second) != (v[b].second - v[a].second) * (q.first - v[a].first);
            if (ok) v.push_back(q), used.insert(q);
        }
    }
    shuffle(v.begin(), v.end(), rng);
    print(v);
    return 0;
}
