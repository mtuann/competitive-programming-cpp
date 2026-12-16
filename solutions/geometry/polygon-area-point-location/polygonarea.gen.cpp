// Test generator for CSES 2191 Polygon Area (3 <= n <= 1000, |x|, |y| <= 1e9, a simple polygon given in boundary
// order, either direction). Output of the problem: 2 * area.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "x y".
//   small  n <= 9, |x|, |y| <= 6: random points sorted by angle around their centroid, kept when the polygon is
//          simple; sometimes a vertex in the middle of an edge; random direction and start vertex
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000 (994 for the spiral), |x|, |y| <= 1e9; shape by seed % 4: 0 a star-shaped polygon of radius up to
//          1e9; 1 a spiral strip of 124 turns (running sum far above 9.2e18); 2 the 2e9 x 2e9 square with 250 vertices
//          on each side (collinear vertices); 3 a comb of 499 teeth
// Edge cases:
//   1. triangle (0,0) (1,0) (0,1): 2A = 1, the smallest odd answer
//   2. the same triangle clockwise
//   3. the square with corners (+-1e9, +-1e9): 2A = 8e18, the largest answer (fits long long)
//   4. a 2 x 2 square at (1e9 - 2 .. 1e9): every product is about 1e18 and they cancel, the answer is 8
//   5. collinear consecutive vertices on every side of a 4 x 4 square
//   6. a concave arrow (0,0) (6,0) (6,6) (3,2) (0,6)
//   7. the 18-vertex spiral strip of the topic page: 2A = 1.47e18, running sum up to 1.438e19
//   8. a thin triangle (-1e9,-1e9) (1e9,1e9-1) (1e9,1e9): 2A = 2e9
//   9. a clockwise triangle with every coordinate near -1e9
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

void print(const vector<P> &p) {
    cout << p.size() << '\n';
    for (auto &q : p) cout << q.x << ' ' << q.y << '\n';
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
    switch (k) {
        case 1: print({{0, 0}, {1, 0}, {0, 1}}); return true;
        case 2: print({{0, 0}, {0, 1}, {1, 0}}); return true;
        case 3: print({{-C, -C}, {C, -C}, {C, C}, {-C, C}}); return true;
        case 4: print({{C - 2, C - 2}, {C, C - 2}, {C, C}, {C - 2, C}}); return true;
        case 5: print({{0, 0}, {2, 0}, {4, 0}, {4, 1}, {4, 4}, {3, 4}, {1, 4}, {0, 4}, {0, 2}}); return true;
        case 6: print({{0, 0}, {6, 0}, {6, 6}, {3, 2}, {0, 6}}); return true;
        case 7: print(spiral(C, 100000000, 2, 50000000)); return true;
        case 8: print({{-C, -C}, {C, C - 1}, {C, C}}); return true;
        case 9: print({{-C, -C}, {-C + 3, -C + 7}, {-C + 5, -C + 1}}); return true;
    }
    return false;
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
            p.back().x = -C;  // the last valley sits on the left side
        }
        shuffle_start(p);
    } else {
        p = random_simple((int)rnd(3, 9), rnd(2, 6));
        if (rng() % 3 == 0) {
            int i = (int)rnd(0, (ll)p.size() - 1), j = (i + 1) % p.size();
            if ((p[i].x + p[j].x) % 2 == 0 && (p[i].y + p[j].y) % 2 == 0)
                p.insert(p.begin() + i + 1, P{(p[i].x + p[j].x) / 2, (p[i].y + p[j].y) / 2});
        }
        shuffle_start(p);
    }
    print(p);
    return 0;
}
