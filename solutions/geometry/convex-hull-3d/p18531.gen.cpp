// Test generator for Luogu P18531: 4 <= n <= 2 * 10^5 integer points, |coordinates| <= 10^9, not all in one plane; equal, collinear
// and coplanar points are allowed. Prints n, then n lines "x y z".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n in 4..9; by seed % 4: 0, 1 coordinates in [-r, r], r in 1..3 (many coplanar and equal points); 2 within 1 of a
//          tilted plane with coordinates up to 4.5 * 10^8; 3 coordinates up to 10^9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 200000; shape by seed % 8: 0 on a sphere of radius 10^9 (the slowest and the most memory), 1 the same sorted by x,
//          2 a cone with its base on a circle, sorted by angle, 3 the skewed 58 x 58 x 58 grid and duplicates, 4 the lifted grid
//          (x, y, x^2 + y^2) in row order (every point a corner, many coplanar quadruples), 5 the curve (t, t^2, t^3),
//          |t| <= 1000, each point about 100 times, 6 uniform in the cube, 7 a prism over the parabola y = x^2, |x| <= 31600
//          (two facets with 63201 corners), sorted by x, and duplicates
// Edge cases (every one contains four points that are not coplanar, as promised):
//   1. official sample 1: a tetrahedron
//   2. official sample 2: a cube of side 2 with a duplicate, a point on an edge, in a facet and inside
//   3. the 8 corners of a unit cube: 6 square facets
//   4. the 27 points of a 3 x 3 x 3 grid: centers of facets and edges, and the center of the cube
//   5. a pyramid whose base is a 3 x 3 grid of 9 points, apex first
//   6. the first five points are coplanar, the sixth is not
//   7. 3 equal points, then 4 on the same line, then 2 that leave the line and the plane
//   8. a prism over a 12-gon (lattice points of x^2 + y^2 = 25): two facets with 12 corners
//   9. the cube [-10^9, 10^9]^3 with its center: area 2.4 * 10^19, volume 8 * 10^27
//  10. the cube of 9 with a corner cut off at distance 1: a triangle of side sqrt(2) on a cube of side 2 * 10^9
//  11. a huge flat tetrahedron: base of side 2 * 10^9, height 1
//  12. a unit tetrahedron next to (10^9, 10^9, 10^9): volume 1/6 far from the origin
//  13. 20 random points of the tilted plane z = x + 2y and one point off it
//  14. the skewed grid (x + 2y + z, y - x + 3z, x + y - 2z), 0 <= x, y, z <= 4: collinear points on tilted facets
//  15. the grid of 14 times 62499989: the same facets with coordinates near 10^9, where double rounds the volumes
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
const ll C = 1000000000;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<P>& v) {
    printf("%d\n", (int)v.size());
    for (auto& q : v) printf("%lld %lld %lld\n", q.x, q.y, q.z);
}
bool solid(const vector<P>& v) {                           // are four of the points not coplanar? O(n^4), small n only
    int n = v.size();
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c)
                for (int d = c + 1; d < n; ++d) {
                    __int128 u[3][3];
                    int k = 0;
                    for (int i : {b, c, d}) u[k][0] = v[i].x - v[a].x, u[k][1] = v[i].y - v[a].y, u[k++][2] = v[i].z - v[a].z;
                    if (u[0][0] * (u[1][1] * u[2][2] - u[1][2] * u[2][1]) - u[0][1] * (u[1][0] * u[2][2] - u[1][2] * u[2][0]) +
                            u[0][2] * (u[1][0] * u[2][1] - u[1][1] * u[2][0]) != 0)
                        return true;
                }
    return false;
}
vector<P> grid(int k) {
    vector<P> v;
    for (int i = 0; i < k * k * k; ++i) v.push_back({i % k, i / k % k, i / k / k});
    return v;
}
vector<P> skewed(int k) {
    vector<P> v = grid(k);
    for (auto& q : v) q = {q.x + 2 * q.y + q.z, q.y - q.x + 3 * q.z, q.x + q.y - 2 * q.z};
    return v;
}
vector<P> big_cube() {
    vector<P> v = grid(2);
    for (auto& q : v) q = {2 * C * q.x - C, 2 * C * q.y - C, 2 * C * q.z - C};
    return v;
}

bool edge(int c) {
    vector<P> v;
    switch (c) {
        case 1: print({{0, 0, 0}, {1, 0, 0}, {0, 1, 0}, {0, 0, 1}}); return true;
        case 2: print({{0, 0, 0}, {2, 0, 0}, {0, 2, 0}, {2, 2, 0}, {0, 0, 2}, {2, 0, 2}, {0, 2, 2}, {2, 2, 2}, {0, 0, 0}, {1, 0, 0}, {1, 1, 0}, {1, 1, 1}}); return true;
        case 3: print(grid(2)); return true;
        case 4: v = grid(3), shuffle(v.begin(), v.end(), rng); break;
        case 5:
            v.push_back({1, 1, 3});
            for (int i = 0; i < 9; ++i) v.push_back({i % 3, i / 3, 0});
            break;
        case 6: v = {{0, 0, 0}, {2, 0, 0}, {1, 1, 0}, {2, 2, 0}, {0, 2, 0}, {1, 1, 2}}; break;
        case 7: v = {{1, 2, 3}, {1, 2, 3}, {1, 2, 3}, {2, 4, 6}, {3, 6, 9}, {0, 0, 0}, {-1, -2, -3}, {5, 0, 0}, {0, 0, 7}}; break;
        case 8:
            for (int x = -5; x <= 5; ++x)
                for (int y = -5; y <= 5; ++y)
                    if (x * x + y * y == 25) v.push_back({x, y, 0}), v.push_back({x, y, 7});
            shuffle(v.begin(), v.end(), rng);
            break;
        case 9: v = big_cube(), v.push_back({0, 0, 0}); break;
        case 10: v = big_cube(), v[7] = {C - 1, C, C}, v.push_back({C, C - 1, C}), v.push_back({C, C, C - 1}); break;
        case 11: v = {{-C, -C, 0}, {C, -C, 0}, {0, C, 0}, {1, 2, 1}}; break;
        case 12: v = {{C, C, C}, {C - 1, C, C}, {C, C - 1, C}, {C, C, C - 1}}; break;
        case 13:
            for (int i = 0; i < 20; ++i) {
                ll x = rnd(-5, 5), y = rnd(-5, 5);
                v.push_back({x, y, x + 2 * y});
            }
            v.push_back({0, 0, 9});
            break;
        case 14: v = skewed(5), shuffle(v.begin(), v.end(), rng); break;
        case 15:
            v = skewed(5), shuffle(v.begin(), v.end(), rng);
            for (auto& q : v) q = {q.x * 62499989, q.y * 62499989, q.z * 62499989};
            break;
        default: return false;
    }
    print(v);
    return true;
}

P on_sphere() {
    double a = rnd(0, C) / 1e9 * 2 * acos(-1.0), z = rnd(-C, C) / 1e9, s = sqrt(1 - z * z);
    return {(ll)(C * s * cos(a)), (ll)(C * s * sin(a)), (ll)(C * z)};
}

const int N = 200000;
vector<P> max_case(int shape) {
    vector<P> v;
    if (shape == 3) v = skewed(58);
    else if (shape == 4)
        for (ll x = -224; x < 224; ++x)
            for (ll y = -224; y < 224 && (int)v.size() < N; ++y) v.push_back({x, y, x * x + y * y});
    else if (shape == 7)
        for (ll x = -31600; x <= 31600; ++x) v.push_back({x, x * x, 0}), v.push_back({x, x * x, C});
    else
        for (int i = 0; i < N; ++i) {
            ll t = i / 100 - 1000;
            if (shape <= 1) v.push_back(on_sphere());
            if (shape == 2) v.push_back(i ? P{(ll)(C * cos(i * 3e-5)), (ll)(C * sin(i * 3e-5)), 0} : P{0, 0, C});
            if (shape == 5) v.push_back({t, t * t, t * t * t});
            if (shape == 6) v.push_back({rnd(-C, C), rnd(-C, C), rnd(-C, C)});
        }
    if (shape == 1) sort(v.begin(), v.end(), [](const P& a, const P& b) { return a.x < b.x; });
    while ((int)v.size() < N) v.push_back(v[rnd(0, v.size() - 1)]);  // fill up with duplicates
    return v;
}

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        print(max_case(seed % 8));
        return 0;
    }
    vector<P> v;
    do {
        int n = rnd(4, 9);
        ll r = seed % 4 == 3 ? C : rnd(1, 3);
        v.assign(n, {});
        for (auto& q : v) q = {rnd(-r, r), rnd(-r, r), rnd(-r, r)};
        if (seed % 4 == 2)                                 // near one tilted plane, far from the origin
            for (auto& q : v) q.x *= 100000000, q.y *= 100000000, q.z = q.x - q.y / 2 + rnd(-1, 1);
    } while (!solid(v));
    print(v);
    return 0;
}
