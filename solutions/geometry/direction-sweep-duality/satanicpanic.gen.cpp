// Test generator for Codeforces 1146H: 5 <= n <= 300, |x|, |y| <= 1e6, no three points collinear.
// Prints n, then n lines "x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10 in a box of half-width 4..12 (many parallel pairs)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 300, shape by seed % 3: 0 random in the full box; 1 the parabola y = x^2, |x| <= 150 (every 5-set counts:
//          C(300, 5) = 19582837560, beyond 32 bits); 2 random in a box of half-width 1000
// Edge cases:
//   1-3. the three official samples
//   4. a regular-looking pentagon plus its center
//   5. four points with one inside their hull, and a far point: no pentagon
//   6. seven points of a parabola: C(7, 5) = 21
//   7. a hexagon with three pairs of parallel sides: C(6, 5) = 6
//   8. the corners of the box and one point near an edge
//   9. a pentagon with a horizontal bottom side to the right: its first edge has angle exactly 0
//  10. a pentagon with a horizontal top side: an edge of angle exactly 180 degrees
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
const ll B = 1000000;

void print(const vector<P> &v) {
    cout << v.size() << '\n';
    for (auto &[x, y] : v) cout << x << ' ' << y << '\n';
}
vector<P> general(int n, ll r) {  // rejection: no three collinear
    vector<P> v;
    set<P> used;
    for (int tries = 0; (int)v.size() < n && (tries < 20000 || v.size() < 5); ++tries) {
        P q = {rnd(-r, r), rnd(-r, r)};
        bool ok = !used.count(q);
        for (size_t a = 0; a < v.size() && ok; ++a)
            for (size_t b = a + 1; b < v.size() && ok; ++b)
                ok = (v[b].first - v[a].first) * (q.second - v[a].second) != (v[b].second - v[a].second) * (q.first - v[a].first);
        if (ok) v.push_back(q), used.insert(q);
    }
    return v;
}

bool edge(int c) {
    switch (c) {
        case 1: print({{0, 0}, {0, 2}, {2, 0}, {2, 2}, {1, 3}}); return true;
        case 2: print({{0, 0}, {4, 0}, {0, 4}, {4, 4}, {2, 3}}); return true;
        case 3:
            print({{841746, 527518}, {595261, 331297}, {-946901, 129987}, {670374, -140388}, {-684770, 309555},
                   {-302589, 415564}, {-387435, 613331}, {-624940, -95922}, {945847, -199224}, {24636, -565799}});
            return true;
        case 4: print({{0, 10}, {10, 3}, {6, -8}, {-6, -8}, {-10, 3}, {1, 1}}); return true;
        case 5: print({{0, 0}, {10, 0}, {0, 10}, {3, 2}, {-100, -101}}); return true;
        case 6: print({{-3, 9}, {-2, 4}, {-1, 1}, {0, 0}, {1, 1}, {2, 4}, {3, 9}}); return true;
        case 7: print({{2, 0}, {1, 2}, {-1, 2}, {-2, 0}, {-1, -2}, {1, -2}}); return true;
        case 8: print({{-B, -B}, {B, -B}, {B, B}, {-B, B}, {1, B - 1}}); return true;
        case 9: print({{0, 0}, {4, 0}, {6, 3}, {3, 7}, {-2, 4}}); return true;
        case 10: print({{0, 5}, {4, 5}, {6, 3}, {3, -2}, {-2, 1}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> v;
    if (mode == "max") {
        if (seed % 3 == 1)
            for (ll x = -150; x < 150; ++x) v.push_back({x, x * x});
        else v = general(300, seed % 3 == 0 ? B : 1000);
    } else v = general(rnd(5, 10), rnd(4, 12));
    shuffle(v.begin(), v.end(), rng);
    print(v);
    return 0;
}
