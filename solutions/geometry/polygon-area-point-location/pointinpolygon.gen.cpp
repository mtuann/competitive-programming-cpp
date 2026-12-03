// Test generator for CSES 2192 Point in Polygon (3 <= n <= 1000, 1 <= m <= 1000, |x|, |y| <= 1e9, a simple polygon
// in boundary order, either direction). Output of the problem: INSIDE / OUTSIDE / BOUNDARY per query point.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", n lines "x y" (polygon), m lines "x y".
//   small  n <= 9, |x|, |y| <= 6 (random points sorted by angle around their centroid, kept when simple, sometimes a
//          vertex in the middle of an edge), m <= 12 queries in -7..7, about a third of them a vertex or a lattice
//          point on an edge; random direction and start vertex
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 1000 (994 vertices for the spiral), |x|, |y| <= 1e9; shape by seed % 4: 0 a star-shaped polygon,
//          1 a spiral strip, 2 the 2e9 square with 250 vertices per side, 3 a comb of 499 teeth; queries: random
//          points, vertices, points on the horizontal lines through vertices, edge midpoints
// Edge cases (each one polygon with several queries):
//   1. the sample of the statement
//   2. the sample polygon clockwise, with the same queries
//   3. a diamond: the ray from the centre passes through a vertex (one neighbour below, one above): INSIDE
//   4. a triangle: rays that touch its peak vertex from outside and from inside
//   5. a notch (valley vertex on the ray) and points beside it
//   6. a square: rays along the bottom and top edges, points on the edge lines beyond the edges, the corners
//   7. collinear consecutive vertices (a vertex in the middle of each side) and rays through them
//   8. a comb: rays through 4 peaks or 4 valleys at once
//   9. the square with corners (+-1e9, +-1e9): corners, sides, centre (cross products up to 4e18)
//  10. a thin triangle (-1e9,-1e9) (1e9,1e9-1) (1e9,1e9): queries 1 / (2e9) away from its long edge
//  11. n = 3, m = 1: a query far outside, left of the polygon on the line of a vertex
//  12. the triangle (-1e9,-1e9) (1e9,1e9-1) (1e9,-1e9) and q = (-1e9+1, -1e9+1): the ray meets the long edge
//      5e-10 to the right of q (OUTSIDE); a double computation of that x rounds onto q and says INSIDE
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;
typedef __int128 i128;
struct P { ll x, y; };

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
const ll C = 1000000000;

void print(const vector<P> &p, const vector<P> &q) {
    cout << p.size() << ' ' << q.size() << '\n';
    for (auto &v : p) cout << v.x << ' ' << v.y << '\n';
    for (auto &v : q) cout << v.x << ' ' << v.y << '\n';
}
i128 orient(P a, P b, P c) { return (i128)(b.x - a.x) * (c.y - a.y) - (i128)(b.y - a.y) * (c.x - a.x); }
bool on_seg(P a, P b, P p) {
    return orient(a, b, p) == 0 && (i128)(a.x - p.x) * (b.x - p.x) + (i128)(a.y - p.y) * (b.y - p.y) <= 0;
}
bool touch(P a, P b, P c, P d) {
    i128 d1 = orient(a, b, c), d2 = orient(a, b, d), d3 = orient(c, d, a), d4 = orient(c, d, b);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
    return on_seg(a, b, c) || on_seg(a, b, d) || on_seg(c, d, a) || on_seg(c, d, b);
}
bool simple(const vector<P> &p) {
    int n = p.size();
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            if (p[i].x == p[j].x && p[i].y == p[j].y) return false;
    for (int i = 0; i < n; ++i) {
        P a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
        if (orient(a, b, c) == 0 && (i128)(a.x - b.x) * (c.x - b.x) + (i128)(a.y - b.y) * (c.y - b.y) > 0) return false;
    }
    for (int i = 0; i < n; ++i)
        for (int j = i + 2; j < n; ++j)
            if (!(i == 0 && j == n - 1) && touch(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return false;
    for (int k = 2; k < n; ++k)
        if (orient(p[0], p[1], p[k]) != 0) return true;
    return false;
}
vector<P> random_simple(int n, ll c) {
    while (true) {
        vector<P> p(n);
        for (auto &q : p) q = {rnd(-c, c), rnd(-c, c)};
        double cx = 0, cy = 0;
        for (auto &q : p) cx += q.x, cy += q.y;
        cx /= n, cy /= n;
        sort(p.begin(), p.end(), [&](P a, P b) { return atan2(a.y - cy, a.x - cx) < atan2(b.y - cy, b.x - cx); });
        if (simple(p)) return p;
    }
}
// a square spiral strip: outer path of `turns` turns, then the same path shifted inward by w, reversed.
vector<P> spiral(ll R, ll d, int turns, ll w) {
    auto path = [&](ll off) {
        vector<P> pts;
        ll a = -R + off, b = R - off;
        pts.push_back({a, a});
        for (int t = 0; t < turns; ++t) {
            pts.push_back({b, a});
            pts.push_back({b, b});
            pts.push_back({a, b});
            pts.push_back({a, a + d});
            a += d, b -= d;
        }
        return pts;
    };
    vector<P> A = path(0), B = path(w);
    A.insert(A.end(), B.rbegin(), B.rend());
    return A;
}
void shuffle_start(vector<P> &p) {
    if (rng() % 2) reverse(p.begin(), p.end());
    rotate(p.begin(), p.begin() + rnd(0, (ll)p.size() - 1), p.end());
}


bool edge(int k) {
    vector<P> sample = {{1, 1}, {4, 2}, {3, 5}, {1, 4}}, sq = {{2, 3}, {3, 1}, {1, 3}};
    switch (k) {
        case 1: print(sample, sq); return true;
        case 2: print({{1, 4}, {3, 5}, {4, 2}, {1, 1}}, sq); return true;
        case 3: print({{0, -3}, {3, 0}, {0, 3}, {-3, 0}}, {{0, 0}, {3, 0}, {4, 0}, {-3, 0}, {-4, 0}, {1, 2}, {2, 2}}); return true;
        case 4: print({{0, 0}, {4, 0}, {2, 3}}, {{-1, 3}, {2, 3}, {5, 3}, {2, 1}, {1, 0}, {-1, 0}, {3, 2}}); return true;
        case 5: print({{0, 0}, {7, 0}, {7, 6}, {4, 3}, {1, 6}}, {{2, 3}, {4, 3}, {4, 4}, {6, 3}, {8, 3}, {-1, 3}, {4, 2}}); return true;
        case 6: print({{0, 0}, {4, 0}, {4, 4}, {0, 4}}, {{-1, 0}, {-1, 4}, {2, 0}, {5, 0}, {0, 0}, {5, 4}, {2, 4}, {2, 2}, {4, 4}}); return true;
        case 7: print({{0, 0}, {2, 0}, {4, 0}, {4, 2}, {4, 4}, {2, 4}, {0, 4}, {0, 2}},
                      {{-1, 2}, {1, 2}, {2, 0}, {2, 4}, {5, 2}, {3, 3}, {-1, 0}, {0, 2}}); return true;
        case 8: print({{0, 0}, {8, 0}, {8, 4}, {7, 2}, {6, 4}, {5, 2}, {4, 4}, {3, 2}, {2, 4}, {1, 2}, {0, 4}},
                      {{-1, 2}, {-1, 4}, {-1, 3}, {1, 3}, {3, 3}, {0, 3}, {4, 3}, {9, 2}, {6, 4}, {3, 2}}); return true;
        case 9: print({{-C, -C}, {C, -C}, {C, C}, {-C, C}}, {{C, C}, {-C, 0}, {0, 0}, {C - 1, -C + 1}, {0, C}, {-C, -C}}); return true;
        case 10: print({{-C, -C}, {C, C - 1}, {C, C}},
                       {{0, 0}, {1, 0}, {C - 1, C - 2}, {C, C - 1}, {C - 1, C - 1}, {-C + 2, -C + 1}}); return true;
        case 11: print({{0, 0}, {5, 1}, {2, 4}}, {{-C, 4}}); return true;
        case 12: print({{-C, -C}, {C, C - 1}, {C, -C}}, {{-C + 1, -C + 1}, {-C + 1, -C}, {C - 1, -C + 1}}); return true;
    }
    return false;
}

vector<P> queries(const vector<P> &p, int m, ll lo, ll hi) {
    vector<P> q;
    int n = p.size();
    while ((int)q.size() < m) {
        int t = rnd(0, 5);
        P a = p[rnd(0, n - 1)];
        if (t == 0) q.push_back(a);
        else if (t == 1) {
            int i = rnd(0, n - 1), j = (i + 1) % n;
            if ((p[i].x + p[j].x) % 2 == 0 && (p[i].y + p[j].y) % 2 == 0) q.push_back({(p[i].x + p[j].x) / 2, (p[i].y + p[j].y) / 2});
        } else if (t == 2) q.push_back({rnd(lo, hi), a.y});
        else q.push_back({rnd(lo, hi), rnd(lo, hi)});
    }
    return q;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> p;
    if (mode == "max") {
        int shape = seed % 4;
        if (shape == 0) {
            const int n = 1000;
            do {
                p.clear();
                for (int i = 0; i < n; ++i) {
                    double ang = 2 * M_PI * (i + 0.1 + 0.8 * (rng() % 1000) / 1000.0) / n;
                    double r = 5e8 + (rng() % 500000001);
                    p.push_back({llround(r * cos(ang)), llround(r * sin(ang))});
                }
            } while (!simple(p));
        } else if (shape == 1) {
            p = spiral(C, 8000000, 124, 4000000);
        } else if (shape == 2) {
            const int k = 250;
            for (int i = 0; i < k; ++i) p.push_back({-C + 2 * C / k * i, -C});
            for (int i = 0; i < k; ++i) p.push_back({C, -C + 2 * C / k * i});
            for (int i = 0; i < k; ++i) p.push_back({C - 2 * C / k * i, C});
            for (int i = 0; i < k; ++i) p.push_back({-C, C - 2 * C / k * i});
        } else {
            const int teeth = 499;
            ll step = 2 * C / (2 * teeth);
            p.push_back({-C, -C});
            p.push_back({C, -C});
            for (int t = teeth - 1; t >= 0; --t) {
                ll x0 = -C + 2 * t * step;
                p.push_back({x0 + 2 * step, C - rnd(0, C / 2)});
                p.push_back({x0 + step, rnd(-C / 2, 0)});
            }
            p.back().x = -C;
        }
        shuffle_start(p);
        print(p, queries(p, 1000, -C, C));
    } else {
        ll c = rnd(2, 6);
        p = random_simple((int)rnd(3, 9), c);
        if (rng() % 3 == 0) {
            int i = (int)rnd(0, (ll)p.size() - 1), j = (i + 1) % p.size();
            if ((p[i].x + p[j].x) % 2 == 0 && (p[i].y + p[j].y) % 2 == 0)
                p.insert(p.begin() + i + 1, P{(p[i].x + p[j].x) / 2, (p[i].y + p[j].y) / 2});
        }
        shuffle_start(p);
        print(p, queries(p, (int)rnd(1, 12), -c - 1, c + 1));
    }
    return 0;
}
