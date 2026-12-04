// Test generator for AOJ CGL_7_E Cross Points of Circles: two lines "cx cy r", |cx|, |cy| <= 1e4,
// 1 <= r <= 1e4, different centers, at least one common point.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  coordinates in [-6, 6], radii in [1, 6], kept only if the circles meet (many tangencies)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    the full range; shape by seed % 4: 0 random crossing pairs; 1 touching outside (d = r1 + r2 from a
//          Pythagorean direction, scaled up); 2 touching inside (d = r2 - r1); 3 almost touching: d^2 = (r1 + r2)^2 - 1
// Edge cases:
//   1. sample 1: (0, 0, 2), (2, 0, 2): a vertical chord, equal x
//   2. sample 2: (0, 0, 2), (0, 3, 1): touching outside at (0, 2)
//   3. touching inside: (0, 0, 5), (3, 4, 10)
//   4. same radius, centers on a diagonal: (0, 0, 5), (6, 8, 5) (one point, (3, 4))
//   5. a horizontal chord: (0, 0, 5), (0, 6, 5): same y for both points, x of opposite signs
//   6. almost touching outside: (0, 0, 1), (2, 2, 2): d^2 = 8 = 3^2 - 1, the points are about 0.94 apart
//   7. almost touching inside: (0, 0, 10), (3, 1, 7): d^2 = 10 = 3^2 + 1
//   8. the largest coordinates: (-10000, -10000, 10000), (10000, 10000, 10000) are too far apart, so
//      (-10000, -10000, 10000), (2000, 6000, 10000): d = 20000, touching outside at (-4000, -2000)
//   9. touching inside at the box edge: (10000, 10000, 10000), (10000, 9999, 9999)
//  10. a tiny circle on a huge one: (0, 0, 10000), (6000, 8000, 1) (two points)
//  11. a tiny circle touching a huge one from inside: (0, 0, 10000), (5997, 7996, 5)  (d = 9995)
//  12. crossing at right angles: (0, 0, 3), (5, 0, 4) (points (1.8, -2.4), (1.8, 2.4))
//  13. equal radii 10^4 at distance 10^4: K = 3 * 10^16 needs 64-bit integers
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;
using ll = long long;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
const ll L = 10000;

void print(ll a, ll b, ll c, ll d, ll e, ll f) { printf("%lld %lld %lld\n%lld %lld %lld\n", a, b, c, d, e, f); }
bool meet(ll x1, ll y1, ll r1, ll x2, ll y2, ll r2) {
    ll d2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
    return d2 > 0 && d2 <= (r1 + r2) * (r1 + r2) && d2 >= (r1 - r2) * (r1 - r2);
}
bool inbox(ll x, ll y, ll r) { return llabs(x) <= L && llabs(y) <= L && r >= 1 && r <= L; }

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 7919 + 17);
    if (mode == "edge") {
        switch (seed) {
            case 1: print(0, 0, 2, 2, 0, 2); break;
            case 2: print(0, 0, 2, 0, 3, 1); break;
            case 3: print(0, 0, 5, 3, 4, 10); break;
            case 4: print(0, 0, 5, 6, 8, 5); break;
            case 5: print(0, 0, 5, 0, 6, 5); break;
            case 6: print(0, 0, 1, 2, 2, 2); break;
            case 7: print(0, 0, 10, 3, 1, 7); break;
            case 8: print(-10000, -10000, 10000, 2000, 6000, 10000); break;
            case 9: print(10000, 10000, 10000, 10000, 9999, 9999); break;
            case 10: print(0, 0, 10000, 6000, 8000, 1); break;
            case 11: print(0, 0, 10000, 5997, 7996, 5); break;
            case 12: print(0, 0, 3, 5, 0, 4); break;
            case 13: print(0, 0, 10000, 10000, 0, 10000); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "small") {
        for (;;) {
            ll x1 = rnd(-6, 6), y1 = rnd(-6, 6), r1 = rnd(1, 6), x2 = rnd(-6, 6), y2 = rnd(-6, 6), r2 = rnd(1, 6);
            if (meet(x1, y1, r1, x2, y2, r2)) return print(x1, y1, r1, x2, y2, r2), 0;
        }
    }
    // max
    static const ll dirs[][3] = {{3, 4, 5}, {5, 12, 13}, {8, 15, 17}, {7, 24, 25}, {20, 21, 29}, {1, 0, 1}};
    for (;;) {
        int shape = seed % 4;
        ll x1 = rnd(-L, L), y1 = rnd(-L, L), r1 = rnd(1, L), x2, y2, r2;
        if (shape == 0) {
            x2 = rnd(-L, L), y2 = rnd(-L, L), r2 = rnd(1, L);
        } else if (shape == 3) {                            // d^2 = s^2 - 1 with s = r1 + r2: search x^2 + y^2 = s^2 - 1
            ll s = rnd(2, 2 * L), dx = rnd(1, s - 1), rest = s * s - 1 - dx * dx;
            ll dy = (ll)llround(sqrt((double)rest));
            if (dy * dy != rest) continue;
            r1 = rnd(1, s - 1), r2 = s - r1, x2 = x1 + (rng() % 2 ? dx : -dx), y2 = y1 + (rng() % 2 ? dy : -dy);
        } else {
            const ll *dd = dirs[rnd(0, 5)];
            ll k = rnd(1, 2 * L / dd[2]), d = k * dd[2];
            if (shape == 1) {
                if (d < 2) continue;
                r1 = rnd(1, d - 1), r2 = d - r1;            // touching outside
            } else {
                if (d + 1 > L) continue;
                r2 = rnd(d + 1, L), r1 = r2 - d;            // touching inside: r2 - r1 = d
            }
            x2 = x1 + k * dd[0] * (rng() % 2 ? 1 : -1), y2 = y1 + k * dd[1] * (rng() % 2 ? 1 : -1);
            if (rng() % 2) swap(x2, y2), swap(x1, y1);
        }
        if (inbox(x1, y1, r1) && inbox(x2, y2, r2) && meet(x1, y1, r1, x2, y2, r2)) {
            if (rng() % 2) print(x1, y1, r1, x2, y2, r2);
            else print(x2, y2, r2, x1, y1, r1);
            return 0;
        }
    }
}
