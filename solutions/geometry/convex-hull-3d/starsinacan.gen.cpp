// Test generator for Kattis starsinacan: 4 <= n <= 1000 distinct integer points, |coordinates| <= 1000, no four coplanar.
// Prints n, then n lines "x y z".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n in 4..7, coordinates in [-r, r], r in 3..8 (fewer points when no further point fits)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000; shape by seed % 2: 0 on a sphere of radius 1000 (about 1960 faces, all stars on the hull), 1 uniform in the
//          cube. Four coplanar stars are not excluded (too slow to check); the solution does not depend on the promise.
// Edge cases:
//   1-3. the official samples
//   4. a regular tetrahedron with the largest coordinates: all four faces give the same can
//   5. a needle: three stars close together and one far away
//   6. a flat tetrahedron of height 1 over a huge base
//   7. a tetrahedron with 3 stars inside
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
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
void print(const vector<P>& p) {
    printf("%d\n", (int)p.size());
    for (auto& a : p) printf("%lld %lld %lld\n", a.x, a.y, a.z);
}
P sphere(double R) {
    double a = rnd(0, 1000000000) / 1e9 * 2 * acos(-1.0), z = rnd(-1000000000, 1000000000) / 1e9, s = sqrt(1 - z * z);
    return {llround(R * s * cos(a)), llround(R * s * sin(a)), llround(R * z)};
}

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    const ll L = 1000;
    if (mode == "edge") {
        if (seed == 1) print({{1, 0, 0}, {1, 1, 0}, {0, 0, 0}, {0, 0, 1}});
        else if (seed == 2) print({{-100, 0, 0}, {10, 0, 10}, {-10, -10, -10}, {0, 0, 0}});
        else if (seed == 3) print({{10, 20, 30}, {0, 0, 0}, {-100, 1000, -20}, {100, -20, 33}, {8, -7, 900}, {-100, -223, -23}, {3, 0, 3}});
        else if (seed == 4) print({{-L, -L, -L}, {L, L, -L}, {L, -L, L}, {-L, L, L}});
        else if (seed == 5) print({{0, 0, 0}, {1, 0, 0}, {0, 1, 0}, {L, L - 1, L}});
        else if (seed == 6) print({{-L, -L, 0}, {L, -L, 0}, {0, L, 0}, {1, 2, 1}});
        else if (seed == 7) print({{0, 0, 0}, {50, 1, 0}, {0, 60, 2}, {3, 0, 70}, {5, 6, 7}, {9, 8, 5}, {10, 11, 13}});
        else return 3;
        return 0;
    }
    vector<P> p;
    if (mode == "max") {
        set<array<ll, 3>> used;
        while (p.size() < 1000) {
            P a = seed % 2 == 0 ? sphere(L) : P{rnd(-L, L), rnd(-L, L), rnd(-L, L)};
            if (used.insert({a.x, a.y, a.z}).second) p.push_back(a);
        }
        print(p);
        return 0;
    }
    int n = rnd(4, 7), r = rnd(3, 8);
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
    print(p);
    return 0;
}
