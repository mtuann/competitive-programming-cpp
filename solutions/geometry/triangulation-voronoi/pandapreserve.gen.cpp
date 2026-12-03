// Generator for Panda Preserve.  Usage: ./gen <seed> [small|edge|max]
// Every polygon is simple, has distinct vertices and is printed counter-clockwise, as the statement promises.
//
// Edge cases (./gen k edge, exit code 3 after the last one):
//   1  sample 1 (answer 50)
//   2  sample 2
//   3  sample 3: three collinear vertices on x = 0
//   4  the smallest n: a triangle
//   5  a square: four cocircular sites, the Voronoi vertex at the center is shared by two Delaunay triangles
//   6  the 12 lattice points on the circle of radius 5 as a convex polygon: all cocircular, the answer is 5
//   7  a needle triangle at the extreme coordinates: its circumcenter is far outside, the answer is on an edge
//   8  a comb: most Voronoi vertices lie outside the polygon
//   9  an L shape (one reflex vertex)
//  10  a long rectangle with collinear vertices on both long sides (many cocircular quadruples)
//  11  the square with corners (+-1e4, +-1e4): the largest possible answer, 1e4 * sqrt(2)
//  12  a star with 8 spikes (Voronoi rays of the hull edges cross the polygon)
//
// small: 3..9 vertices, coordinates in [-6, 6] or [-1e4, 1e4]: star-shaped polygons, or random closed paths untangled
//        by 2-opt moves; both kinds checked for simplicity before printing.
// max:   n = 2000 in four shapes by seed: a convex near-circle of radius 1e4 (almost cocircular sites), a random star on
//        exact rays from the origin, a comb with 500 teeth (collinear and cocircular everywhere), and a star whose rays
//        are short (tiny coordinates, many collinear triples).

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;
using P = pair<ll, ll>;
static const ll LIM = 10000;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

ll orient(P a, P b, P c) { return (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first); }
bool on_seg(P a, P b, P p) {
    return orient(a, b, p) == 0 && min(a.first, b.first) <= p.first && p.first <= max(a.first, b.first) &&
           min(a.second, b.second) <= p.second && p.second <= max(a.second, b.second);
}
bool touch(P a, P b, P c, P d) {
    ll d1 = orient(a, b, c), d2 = orient(a, b, d), d3 = orient(c, d, a), d4 = orient(c, d, b);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
    return on_seg(a, b, c) || on_seg(a, b, d) || on_seg(c, d, a) || on_seg(c, d, b);
}
ll area2(const vector<P> &p) {
    ll s = 0;
    for (size_t i = 0; i < p.size(); ++i) {
        P a = p[i], b = p[(i + 1) % p.size()];
        s += a.first * b.second - a.second * b.first;
    }
    return s;
}
bool simple(const vector<P> &p) {
    int n = (int)p.size();
    if (n < 3 || area2(p) == 0) return false;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            if (p[i] == p[j]) return false;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            P a = p[i], b = p[(i + 1) % n], c = p[j], d = p[(j + 1) % n];
            if (j == i + 1) {
                if (orient(a, b, d) == 0 && (on_seg(a, b, d) || on_seg(c, d, a))) return false;
            } else if (i == 0 && j == n - 1) {
                if (orient(c, d, b) == 0 && (on_seg(c, d, b) || on_seg(a, b, c))) return false;
            } else if (touch(a, b, c, d))
                return false;
        }
    return true;
}

void emit(vector<P> p) {
    if (area2(p) < 0) reverse(p.begin(), p.end());
    printf("%d\n", (int)p.size());
    for (auto [x, y] : p) printf("%lld %lld\n", x, y);
}

// Distinct integer directions sorted by angle; the k-th vertex is direction k times a random factor, so every vertex lies
// exactly on its ray and the polygon is star-shaped around the origin (simple when the origin is strictly inside).
vector<P> star(int n, ll dirRange, ll lim) {
    vector<P> d;
    auto half = [](P p) { return p.second < 0 || (p.second == 0 && p.first < 0); };
    auto same_ray = [](P a, P b) { return orient({0, 0}, a, b) == 0 && a.first * b.first + a.second * b.second > 0; };
    for (int tries = 0; (int)d.size() < n && tries < 100 * n; ++tries) {
        P q{rnd(-dirRange, dirRange), rnd(-dirRange, dirRange)};
        if (q.first == 0 && q.second == 0) continue;
        bool dup = false;
        for (const P &e : d) dup |= same_ray(e, q);
        if (!dup) d.push_back(q);
    }
    sort(d.begin(), d.end(), [&](P a, P b) {
        if (half(a) != half(b)) return half(a) < half(b);
        return orient({0, 0}, a, b) > 0;
    });
    vector<P> out;
    for (const P &q : d) {
        ll m = max(llabs(q.first), llabs(q.second));
        ll k = rnd(1, max(1LL, lim / m));
        out.push_back({q.first * k, q.second * k});
    }
    return out;
}

vector<P> untangle(int n, ll R) {
    vector<P> p;
    while ((int)p.size() < n) {
        P q{rnd(-R, R), rnd(-R, R)};
        if (find(p.begin(), p.end(), q) == p.end()) p.push_back(q);
    }
    for (int it = 0; it < 500; ++it) {
        bool changed = false;
        for (int i = 0; i < n && !changed; ++i)
            for (int j = i + 2; j < n && !changed; ++j) {
                if (i == 0 && j == n - 1) continue;
                if (touch(p[i], p[i + 1], p[j], p[(j + 1) % n])) reverse(p.begin() + i + 1, p.begin() + j + 1), changed = true;
            }
        if (!changed) break;
    }
    return p;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    const char *mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    vector<P> p;
    if (!strcmp(mode, "edge")) {
        switch (seed) {
            case 1: p = {{0, 0}, {170, 0}, {140, 30}, {60, 30}, {0, 70}}; break;
            case 2: p = {{0, 0}, {170, 0}, {140, 30}, {60, 30}, {0, 100}}; break;
            case 3: p = {{0, 0}, {1, 2}, {1, 5}, {0, 2}, {0, 1}}; break;
            case 4: p = {{0, 0}, {6, 0}, {3, 5}}; break;
            case 5: p = {{-3, -3}, {3, -3}, {3, 3}, {-3, 3}}; break;
            case 6: p = {{5, 0}, {4, 3}, {3, 4}, {0, 5}, {-3, 4}, {-4, 3}, {-5, 0}, {-4, -3}, {-3, -4}, {0, -5}, {3, -4}, {4, -3}}; break;
            case 7: p = {{-LIM, -LIM}, {LIM, -LIM + 1}, {LIM, -LIM + 3}}; break;
            case 8: p = {{0, 0}, {7, 0}, {7, 6}, {6, 6}, {6, 1}, {5, 1}, {5, 6}, {4, 6}, {4, 1}, {3, 1}, {3, 6}, {2, 6}, {2, 1}, {1, 1}, {1, 6}, {0, 6}}; break;
            case 9: p = {{0, 0}, {8, 0}, {8, 2}, {2, 2}, {2, 8}, {0, 8}}; break;
            case 10:
                for (int i = 0; i <= 8; ++i) p.push_back({3 * i, 0});
                for (int i = 8; i >= 0; --i) p.push_back({3 * i, 4});
                break;
            case 11: p = {{-LIM, -LIM}, {LIM, -LIM}, {LIM, LIM}, {-LIM, LIM}}; break;
            case 12:
                for (int i = 0; i < 16; ++i) {
                    double a = 2 * M_PI * i / 16;
                    ll r = i % 2 ? 2 : 9;
                    p.push_back({(ll)llround(r * cos(a)), (ll)llround(r * sin(a))});
                }
                break;
            default: return 3;
        }
        emit(p);
        return 0;
    }
    if (!strcmp(mode, "max")) {
        int shape = (int)(seed % 4);
        if (shape == 0) {
            for (int i = 0; i < 2000; ++i) {
                double a = 2 * M_PI * i / 2000;
                p.push_back({(ll)llround(LIM * cos(a)), (ll)llround(LIM * sin(a))});
            }
        } else if (shape == 1 || shape == 3) {
            p = star(2000, shape == 1 ? LIM : 60, shape == 1 ? LIM : 200);
        } else {
            int T = 500;
            p.push_back({-LIM, -LIM});
            p.push_back({-LIM + 20 * (2 * T - 1), -LIM});
            for (int k = T - 1; k >= 0; --k) {
                p.push_back({-LIM + 20 * (2 * k + 1), LIM});
                p.push_back({-LIM + 20 * (2 * k), LIM});
                if (k > 0) p.push_back({-LIM + 20 * (2 * k), -LIM + 10}), p.push_back({-LIM + 20 * (2 * k - 1), -LIM + 10});
            }
        }
        if (!simple(p)) return 4;   // the constraints promise a simple polygon: never print anything else
        emit(p);
        return 0;
    }
    ll R = seed % 2 ? 6 : LIM;
    while (true) {
        int n = (int)rnd(3, 9);
        p = seed % 3 ? star(n, R, R) : untangle(n, R);
        if (simple(p)) break;
    }
    emit(p);
    return 0;
}
