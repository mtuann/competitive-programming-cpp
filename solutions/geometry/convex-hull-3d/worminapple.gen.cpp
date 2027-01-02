// Test generator for Kattis worminapple: 4 <= n <= 1000 integer points, |coordinates| <= 10^4, no four coplanar; 1 <= q <= 10^5
// integer query points inside the hull (points on the surface are generated too: distance 0).
// Prints n, the n points, q, the q points.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n in 4..8, coordinates in [-r, r], r in 3..8 (fewer points when no further point fits); up to 10 queries
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000, q = 10^5; shape by seed % 2: 0 on a sphere of radius 10^4 (about 1990 faces, the slowest), queries at most
//          9000 from the center; 1 uniform in the cube, queries at most 5000 from the center. Points are rounded from random
//          reals, so four coplanar points are not excluded (too slow to check), only very rare; the solution does not care.
// Edge cases:
//   1. the official sample
//   2. n = 4 with the largest coordinates: (-10^4, -10^4, -10^4) and three corners of the cube; queries next to and on the surface
//   3. a flat tetrahedron of height 1 over a huge base: every distance is below 1
//   4. a tetrahedron with 3 inner points: their faces must not survive
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

using ll = long long;
struct P {
    ll x, y, z;
};
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
ll vol(P a, P b, P c, P d) {
    b = {b.x - a.x, b.y - a.y, b.z - a.z}, c = {c.x - a.x, c.y - a.y, c.z - a.z}, d = {d.x - a.x, d.y - a.y, d.z - a.z};
    return (b.y * c.z - b.z * c.y) * d.x + (b.z * c.x - b.x * c.z) * d.y + (b.x * c.y - b.y * c.x) * d.z;
}
bool inside(const vector<P>& p, P q) {                     // in some tetrahedron of the points
    int n = p.size();
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c)
                for (int d = c + 1; d < n; ++d) {
                    ll o = vol(p[a], p[b], p[c], p[d]) > 0 ? 1 : -1;
                    if (o * vol(q, p[b], p[c], p[d]) >= 0 && o * vol(p[a], q, p[c], p[d]) >= 0 && o * vol(p[a], p[b], q, p[d]) >= 0 && o * vol(p[a], p[b], p[c], q) >= 0) return true;
                }
    return false;
}
void print(const vector<P>& p, const vector<P>& q) {
    for (auto* v : {&p, &q}) {
        printf("%d\n", (int)v->size());
        for (auto& a : *v) printf("%lld %lld %lld\n", a.x, a.y, a.z);
    }
}
P ball(double R, bool surface) {
    double a = rnd(0, 1000000000) / 1e9 * 2 * acos(-1.0), z = rnd(-1000000000, 1000000000) / 1e9, s = sqrt(1 - z * z);
    if (!surface) R *= cbrt(rnd(0, 1000000000) / 1e9);
    return {(ll)(R * s * cos(a)), (ll)(R * s * sin(a)), (ll)(R * z)};
}

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    const ll L = 10000;
    if (mode == "edge") {
        if (seed == 1) print({{0, 0, 0}, {100, 0, 0}, {0, 100, 0}, {0, 0, 100}, {20, 20, 20}, {30, 20, 10}}, {{1, 1, 1}, {30, 30, 35}, {7, 8, 9}, {90, 2, 2}});
        else if (seed == 2) print({{-L, -L, -L}, {L, L, -L}, {L, -L, L}, {-L, L, L}}, {{0, 0, 0}, {-L, -L, -L}, {0, 0, -L}, {-L + 3, -L + 3, -L + 4}, {5000, 5000, -5000}});
        else if (seed == 3) print({{-L, -L, 0}, {L, -L, 0}, {0, L, 0}, {1, 2, 1}}, {{0, 0, 0}, {1, 2, 1}, {5, 5, 0}, {-L, -L, 0}});
        else if (seed == 4) print({{0, 0, 0}, {50, 1, 0}, {0, 60, 2}, {3, 0, 70}, {5, 6, 7}, {9, 8, 5}, {10, 11, 13}}, {{5, 6, 7}, {9, 8, 5}, {10, 11, 13}, {12, 12, 12}, {7, 7, 7}});
        else return 3;
        return 0;
    }
    vector<P> p, q;
    if (mode == "max") {
        for (int i = 0; i < 1000; ++i) p.push_back(seed % 2 == 0 ? ball(L, true) : P{rnd(-L, L), rnd(-L, L), rnd(-L, L)});
        for (int i = 0; i < 100000; ++i) q.push_back(ball(seed % 2 == 0 ? 9000 : 5000, false));
        print(p, q);
        return 0;
    }
    int n = rnd(4, 8), r = rnd(3, 8);
    for (int tries = 0; (int)p.size() < n && (tries < 2000 || p.size() < 4); ++tries) {
        P a{rnd(-r, r), rnd(-r, r), rnd(-r, r)};
        int m = p.size();
        bool ok = true;                                    // not equal, not collinear, not coplanar with earlier points
        for (int i = 0; i < m; ++i) ok &= a.x != p[i].x || a.y != p[i].y || a.z != p[i].z;
        for (int i = 0; i < m; ++i)
            for (int j = i + 1; j < m; ++j) {
                if (m == 2) ok &= vol(p[0], p[1], a, {1, 0, 0}) || vol(p[0], p[1], a, {0, 1, 0}) || vol(p[0], p[1], a, {0, 0, 1}) || vol(p[0], p[1], a, {1, 1, 1});
                for (int k = j + 1; k < m; ++k) ok &= vol(p[i], p[j], p[k], a) != 0;
            }
        if (ok) p.push_back(a);
    }
    int want = rnd(1, 10);
    for (int tries = 0; (int)q.size() < want && tries < 300; ++tries) {
        P a{rnd(-r, r), rnd(-r, r), rnd(-r, r)};
        if (inside(p, a)) q.push_back(a);
    }
    if (q.empty()) q.push_back(p[0]);
    print(p, q);
    return 0;
}
