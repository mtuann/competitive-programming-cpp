// Test generator for Codeforces 87E Mogohu-Rea Idol: three convex polygons (3 <= n <= 5*10^4,
// counterclockwise, no three vertices collinear), separated by empty lines, then m <= 10^5 hills;
// all coordinates |x|, |y| <= 5*10^8.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  each city is the strict convex hull of a few random points in [-4, 4]^2 (3..6 vertices),
//          random start vertex; 10 hills, about half of them exact boundary candidates (sums of
//          one vertex per city divided by 3) and the rest random in [-5, 5]^2
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    m = 10^5; by seed % 3: three 5*10^4-gons built from distinct primitive edge vectors;
//          three triangles with coordinates near +-5*10^8; one 5*10^4-gon and two small polygons.
//          Hills sit near the boundary of the sum (vertex sums / 3, jittered by 1).
// Edge cases:
//   1. the statement sample
//   2. three equal triangles, hills at the vertices, at the edge midpoints and just outside
//   3. coordinates at +-5*10^8 (the largest cross products the problem can produce)
//   4. parallel edges in different cities (the sum has merged collinear edges), hills on them
//   5. a hill on every vertex and edge of the sum of three unit squares
//   6. ALL THREE cities listed CLOCKWISE, with a 10 x 10 grid of hills: catches a solution that
//      trusts the statement's promise instead of checking the shoelace sign
//   7. m = 1 and the hill is exactly one third of a vertex of the sum (the fan binary search's corner)
//   8. three needles at +-5*10^8: almost collinear cities, maximal cross products
//   9. three cities with identical edge directions: 18 input edges collapse to a 6-gon
//  10. three equal squares at the coordinate limit, hills at the extremes
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;
struct P { ll x, y; };

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
ll cross(P o, P a, P b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }

string out;
void city(const vector<P> &pl) {
    out += to_string(pl.size()) + "\n";
    for (P p : pl) out += to_string(p.x) + " " + to_string(p.y) + "\n";
    out += "\n";
}
void hills(const vector<P> &h) {
    out += to_string(h.size()) + "\n";
    for (P p : h) out += to_string(p.x) + " " + to_string(p.y) + "\n";
    fputs(out.c_str(), stdout);
}

// strict convex hull (counterclockwise, collinear points dropped), rotated to a random start
vector<P> hull(vector<P> pts) {
    sort(pts.begin(), pts.end(), [](P a, P b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });
    vector<P> h(2 * pts.size() + 1);
    int k = 0;
    for (size_t i = 0; i < pts.size(); ++i) {
        while (k >= 2 && cross(h[k - 2], h[k - 1], pts[i]) <= 0) --k;
        h[k++] = pts[i];
    }
    for (int i = (int)pts.size() - 2, t = k + 1; i >= 0; --i) {
        while (k >= t && cross(h[k - 2], h[k - 1], pts[i]) <= 0) --k;
        h[k++] = pts[i];
    }
    h.resize(max(k - 1, 0));
    if (!h.empty()) rotate(h.begin(), h.begin() + rnd(0, (ll)h.size() - 1), h.end());
    return h;
}

vector<P> small_city(ll r) {
    while (true) {
        vector<P> pts;
        for (int i = (int)rnd(3, 7); i > 0; --i) pts.push_back({rnd(-r, r), rnd(-r, r)});
        vector<P> h = hull(pts);
        if (h.size() >= 3) return h;
    }
}

// n-gon (n even) from n/2 distinct primitive vectors and their negatives, sorted by angle
vector<P> big_city(int n, ll ox, ll oy) {
    vector<P> half;
    for (ll x = -150; x <= 150; ++x)
        for (ll y = 0; y <= 150; ++y)
            if ((y > 0 || x > 0) && gcd(llabs(x), y) == 1) half.push_back({x, y});
    shuffle(half.begin(), half.end(), rng);
    half.resize(n / 2);
    vector<P> v = half;
    for (P p : half) v.push_back({-p.x, -p.y});
    auto upper = [](P p) { return p.y > 0 || (p.y == 0 && p.x > 0); };
    sort(v.begin(), v.end(), [&](P a, P b) {
        if (upper(a) != upper(b)) return upper(a);
        return a.x * b.y - a.y * b.x > 0;
    });
    vector<P> pl;
    P cur{ox, oy};
    for (P d : v) pl.push_back(cur), cur.x += d.x, cur.y += d.y;
    rotate(pl.begin(), pl.begin() + rnd(0, n - 1), pl.end());
    return pl;
}

ll div3(ll s) { return s >= 0 ? s / 3 : -((-s + 2) / 3); }
vector<P> near_hills(const vector<P> c[3], int m, ll jitter, ll lim) {
    vector<P> h;
    for (int i = 0; i < m; ++i) {
        P a = c[0][rnd(0, c[0].size() - 1)], b = c[1][rnd(0, c[1].size() - 1)], d = c[2][rnd(0, c[2].size() - 1)];
        ll x = div3(a.x + b.x + d.x) + rnd(-jitter, jitter), y = div3(a.y + b.y + d.y) + rnd(-jitter, jitter);
        h.push_back({max(-lim, min(lim, x)), max(-lim, min(lim, y))});
    }
    return h;
}

bool edge(int c) {
    vector<P> cs[3];
    vector<P> hs;
    const ll L = 500000000;
    switch (c) {
        case 1:
            cs[0] = {{0, 0}, {1, 0}, {1, 1}};
            cs[1] = {{8, 8}, {5, 5}, {6, 4}, {8, 4}};
            cs[2] = {{-1, -1}, {-3, -1}, {-2, -2}};
            hs = {{0, 0}, {2, 1}, {7, 1}, {1, 1}, {5, 3}};
            break;
        case 2:
            for (auto &x : cs) x = {{0, 0}, {6, 0}, {0, 6}};
            hs = {{0, 0}, {6, 0}, {0, 6}, {3, 0}, {3, 3}, {0, 3}, {-1, 0}, {4, 3}, {3, 4}, {7, 0}, {2, 2}};
            break;
        case 3:
            cs[0] = {{-L, -L}, {L, -L}, {L, L}};
            cs[1] = {{L, L}, {-L, L}, {-L, -L}};
            cs[2] = {{-L, -L}, {L, -L}, {L, L}, {-L, L}};
            hs = {{L, L}, {-L, -L}, {L, -L}, {-L, L}, {0, 0}, {L, L - 1}, {L - 1, -L}, {L / 3, L}};
            break;
        case 4:
            cs[0] = {{0, 0}, {3, 0}, {0, 3}};
            cs[1] = {{0, 0}, {6, 0}, {6, 3}, {0, 3}};
            cs[2] = {{0, 0}, {3, 0}, {3, 3}};
            hs = {{4, 0}, {0, 0}, {1, 0}, {2, 0}, {3, 0}, {4, -1}, {4, 3}, {0, 3}, {0, 1}, {-1, 1}, {1, 3}, {4, 2}};
            break;
        case 5:
            for (auto &x : cs) x = {{0, 0}, {1, 0}, {1, 1}, {0, 1}};
            hs = {{0, 0}, {1, 0}, {1, 1}, {0, 1}, {2, 0}, {0, 2}, {1, 2}, {2, 1}, {2, 2}, {-1, 0}, {3, 1}};
            break;
        case 6:
            // The statement promises counter-clockwise order; all three cities here are CLOCKWISE,
            // so this case fails for any solution that trusts the promise instead of checking the
            // shoelace sign. The brute force hulls all vertex sums and does not care either way.
            cs[0] = {{0, 6}, {6, 0}, {0, 0}};
            cs[1] = {{0, 5}, {4, 1}, {1, 0}, {0, 0}};
            cs[2] = {{2, 4}, {4, 2}, {3, 0}, {0, 1}};
            for (ll x = -2; x <= 7; ++x)
                for (ll y = -2; y <= 7; ++y) hs.push_back({x, y});
            break;
        case 7:
            // m = 1, and the single hill is exactly one third of a vertex of the sum: the query
            // lands on a corner of the polygon, the one place a fan binary search can go wrong.
            cs[0] = {{0, 0}, {3, 0}, {0, 3}};
            cs[1] = {{0, 0}, {3, 0}, {0, 3}};
            cs[2] = {{0, 0}, {3, 0}, {0, 3}};
            hs = {{3, 0}};
            break;
        case 8:
            // Three needles at the coordinate limit: almost collinear, maximal cross products.
            cs[0] = {{-L, -L}, {L, -L}, {L, -L + 1}};
            cs[1] = {{-L, L}, {-L + 1, L}, {-L, L - 1}};
            cs[2] = {{-L, -L}, {L, L}, {L - 1, L}};
            hs = {{0, 0}, {L, L}, {-L, -L}, {L, -L}, {-L, L}, {L / 3, L / 3}, {-L / 3, L / 3}};
            break;
        case 9:
            // Every city has the same six edge directions, so the merge takes both pointers at
            // every step and 18 input edges collapse to a 6-gon.
            for (auto &x : cs) x = {{0, 0}, {2, 0}, {3, 2}, {2, 4}, {0, 4}, {-1, 2}};
            hs = {{0, 0}, {2, 0}, {3, 2}, {2, 4}, {0, 4}, {-1, 2}, {1, 2}, {3, 0}, {-1, -1}, {4, 2}, {2, 5}};
            break;
        case 10:
            // The extreme corners of the allowed range, and hills at the extremes too.
            cs[0] = {{-L, -L}, {L, -L}, {L, L}, {-L, L}};
            cs[1] = {{-L, -L}, {L, -L}, {L, L}, {-L, L}};
            cs[2] = {{-L, -L}, {L, -L}, {L, L}, {-L, L}};
            hs = {{-L, -L}, {L, L}, {L, -L}, {-L, L}, {0, 0}, {L, 0}, {0, -L}};
            break;
        default: return false;
    }
    for (auto &x : cs) city(x);
    hills(hs);
    return true;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> cs[3];
    if (mode == "max") {
        int kind = seed % 3, m = 100000;
        const ll L = 500000000;
        vector<P> hs;
        if (kind == 0) {
            for (auto &x : cs) x = big_city(50000, rnd(-1000000, 1000000), rnd(-1000000, 1000000));
            hs = near_hills(cs, m, 1, L);
        } else if (kind == 1) {
            for (auto &x : cs) {
                vector<P> pts;
                for (int i = 0; i < 6; ++i) pts.push_back({rnd(-L, L), rnd(-L, L)});
                do x = hull(pts); while (x.size() < 3);
            }
            hs = near_hills(cs, m / 2, 1, L);
            for (int i = 0; i < m / 2; ++i) hs.push_back({rnd(-L, L), rnd(-L, L)});
        } else {
            cs[0] = big_city(50000, rnd(-1000000, 1000000), rnd(-1000000, 1000000));
            cs[1] = small_city(1000);
            cs[2] = small_city(1000);
            hs = near_hills(cs, m, 1, L);
        }
        for (auto &x : cs) city(x);
        hills(hs);
        return 0;
    }
    for (auto &x : cs) x = small_city(4);
    vector<P> hs = near_hills(cs, 5, 0, 1000);
    for (int i = 0; i < 5; ++i) hs.push_back({rnd(-5, 5), rnd(-5, 5)});
    shuffle(hs.begin(), hs.end(), rng);
    for (auto &x : cs) city(x);
    hills(hs);
    return 0;
}
