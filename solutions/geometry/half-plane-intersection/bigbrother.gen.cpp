// Generator for Big Brother.  Usage: ./gen <seed> [small|edge|max]
//
// Edge cases (./gen k edge, exit code 3 after the last one):
//   1  the smallest polygon: a triangle (the kernel is the triangle itself)
//   2  the first sample: a T shape whose kernel is the unit square
//   3  the second sample: a zigzag whose kernel is empty
//   4  the whole coordinate square 0..1e7 (the largest possible answer, 1e14)
//   5  a comb with five teeth: empty kernel
//   6  a W shape: the kernel degenerates to a segment (area 0 but not empty)
//   7  a square with extra collinear vertices on every edge (equal edge directions)
//   8  a convex polygon: the kernel is the polygon
//   9  a needle triangle at the largest coordinates (near-parallel edge lines)
//  10  the first sample given COUNTER-clockwise (the orientation must be detected, not assumed)
//  11  a star with 100 spikes around a center: a tiny but non-empty kernel
//  12  a polygon touching x = 0 and y = 0 with one reflex vertex
//
// small: a random polygon of 3..12 vertices in one of three families (star-shaped, convex, comb).
// max:   n = 500000 in four shapes by seed: near-circular (the kernel keeps almost every half-plane),
//        random radii (tiny kernel), a comb (empty kernel), and a half-disc with a subdivided base
//        (many equal edge directions).

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <string>
#include <vector>

using namespace std;

using ll = long long;

static const ll COORD_MAX = 10000000;

// Prints the polygon; `force_cw` turns it clockwise, as the statement gives it. Edge case 10 keeps the
// counter-clockwise order on purpose, so that a solution that assumes clockwise input fails there.
void emit(vector<pair<ll, ll>> pts, bool force_cw = true) {
    // drop repeated consecutive vertices
    vector<pair<ll, ll>> out;
    for (auto &p : pts)
        if (out.empty() || out.back() != p) out.push_back(p);
    while (out.size() > 1 && out.front() == out.back()) out.pop_back();

    if (force_cw) {
        long double twice = 0;
        int n = static_cast<int>(out.size());
        for (int i = 0; i < n; ++i) {
            int j = (i + 1) % n;
            twice += static_cast<long double>(out[i].first) * out[j].second -
                     static_cast<long double>(out[i].second) * out[j].first;
        }
        if (twice > 0) reverse(out.begin(), out.end());   // make it clockwise
    }

    printf("%d\n", static_cast<int>(out.size()));
    for (auto &p : out) printf("%lld %lld\n", p.first, p.second);
}

// A star-shaped polygon: distinct angles around a center, so no two edges cross.
vector<pair<ll, ll>> star(mt19937_64 &rng, int n, ll cx, ll cy, ll rmin, ll rmax) {
    vector<pair<ll, ll>> pts;
    for (int i = 0; i < n; ++i) {
        long double a = 2.0L * acosl(-1.0L) * (i + 0.5L) / n;
        ll r = rmin + static_cast<ll>(rng() % static_cast<unsigned long long>(rmax - rmin + 1));
        pts.push_back({cx + llroundl(r * cosl(a)), cy + llroundl(r * sinl(a))});
    }
    return pts;
}

vector<pair<ll, ll>> comb(int teeth, ll w, ll h) {
    vector<pair<ll, ll>> pts;
    pts.push_back({0, 0});
    for (int i = 0; i < teeth; ++i) {
        ll x0 = 2 * i * w, x1 = (2 * i + 1) * w;
        pts.push_back({x0, h});
        pts.push_back({x1, h});
        pts.push_back({x1, 1});
        pts.push_back({x1 + w, 1});
    }
    pts.push_back({2 * teeth * w, 0});
    return pts;
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed * 6364136223846793005ULL + 1442695040888963407ULL);

    if (mode == "edge") {
        int k = static_cast<int>(seed);
        vector<pair<ll, ll>> p;
        switch (k) {
            case 1:
                p = {{0, 0}, {1, 0}, {0, 1}};
                break;
            case 2:
                p = {{0, 0}, {0, 1}, {1, 1}, {1, 2}, {2, 2}, {2, 1}, {3, 1}, {3, 0}};
                break;
            case 3:
                p = {{0, 0}, {0, 2}, {1, 2}, {1, 1}, {2, 1}, {2, 2}, {3, 2}, {3, 0}};
                break;
            case 4:
                p = {{0, 0}, {COORD_MAX, 0}, {COORD_MAX, COORD_MAX}, {0, COORD_MAX}};
                break;
            case 5:
                p = comb(5, 3, 7);
                break;
            case 6:
                p = {{0, 0}, {0, 2}, {1, 2}, {1, 0}, {2, 0}, {2, 2}, {3, 2}, {3, 0}};
                break;
            case 7:
                p = {{0, 0}, {5, 0}, {10, 0}, {10, 5}, {10, 10}, {5, 10}, {0, 10}, {0, 5}};
                break;
            case 8:
                p = {{0, 0}, {6, 1}, {9, 5}, {7, 9}, {2, 8}, {-1, 4}};
                for (auto &q : p) {
                    q.first += 10;
                    q.second += 10;
                }
                break;
            case 9:
                p = {{0, 0}, {COORD_MAX, 1}, {COORD_MAX, 0}};
                break;
            case 10:
                p = {{3, 0}, {3, 1}, {2, 1}, {2, 2}, {1, 2}, {1, 1}, {0, 1}, {0, 0}};
                break;
            case 11:
                p = star(rng, 100, 500, 500, 100, 400);
                break;
            case 12:
                p = {{0, 0}, {10, 0}, {10, 10}, {5, 4}, {0, 10}};
                break;
            default:
                return 3;
        }
        emit(p, k != 10);
        return 0;
    }

    if (mode == "max") {
        const int n = 500000;
        int shape = static_cast<int>(seed % 4);
        vector<pair<ll, ll>> p;
        ll cx = 5000000, cy = 5000000;
        if (shape == 0) {
            // near-circular: the kernel keeps nearly every half-plane, the deque stays long
            for (int i = 0; i < n; ++i) {
                long double a = 2.0L * acosl(-1.0L) * (i + 0.5L) / n;
                p.push_back({cx + llroundl(4500000.0L * cosl(a)), cy + llroundl(4500000.0L * sinl(a))});
            }
        } else if (shape == 1) {
            p = star(rng, n, cx, cy, 2000000, 4500000);
        } else if (shape == 2) {
            p = comb(n / 4 - 1, 20, 1000000);
        } else {
            // a half disc whose straight base is cut into many collinear vertices
            int half = n / 2;
            for (int i = 0; i < half; ++i) {
                long double a = acosl(-1.0L) * (i + 0.5L) / half;
                p.push_back({cx + llroundl(4500000.0L * cosl(a)), cy + llroundl(4500000.0L * sinl(a))});
            }
            for (int i = 0; i < n - half; ++i) {
                ll x = cx - 4500000 + 9000000LL * i / (n - half);
                p.push_back({x, cy});
            }
        }
        emit(p);
        return 0;
    }

    // small
    int family = static_cast<int>(rng() % 3);
    int n = 3 + static_cast<int>(rng() % 10);
    vector<pair<ll, ll>> p;
    if (family == 0) {
        p = star(rng, n, 100, 100, 20, 90);
    } else if (family == 1) {
        // convex: the hull of random points (a convex polygon is its own kernel)
        vector<pair<ll, ll>> raw;
        for (int i = 0; i < 3 * n; ++i)
            raw.push_back({static_cast<ll>(rng() % 40), static_cast<ll>(rng() % 40)});
        sort(raw.begin(), raw.end());
        raw.erase(unique(raw.begin(), raw.end()), raw.end());
        vector<pair<ll, ll>> h;
        auto cr = [](pair<ll, ll> o, pair<ll, ll> a, pair<ll, ll> b) {
            return (a.first - o.first) * (b.second - o.second) - (a.second - o.second) * (b.first - o.first);
        };
        for (int pass = 0; pass < 2; ++pass) {
            size_t start = h.size();
            for (auto &q : raw) {
                while (h.size() >= start + 2 && cr(h[h.size() - 2], h[h.size() - 1], q) <= 0) h.pop_back();
                h.push_back(q);
            }
            h.pop_back();
            reverse(raw.begin(), raw.end());
        }
        if (h.size() < 3) h = {{0, 0}, {10, 0}, {0, 10}};
        p = h;
    } else {
        p = comb(1 + static_cast<int>(rng() % 3), 1 + static_cast<ll>(rng() % 4), 2 + static_cast<ll>(rng() % 6));
    }
    emit(p);
    return 0;
}
