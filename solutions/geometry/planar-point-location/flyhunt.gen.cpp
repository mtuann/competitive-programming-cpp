// Test generator for Timus 1848: n different flies, m simple polygons without common points (so none is inside another one), vertices
// counter-clockwise.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  a 12 x 12 grid cut into 1..4 boxes, in each box a random simple polygon with 3..6 vertices; flies everywhere on the grid,
//          many on edges and vertices
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    1e5 flies and 1e5 vertices, shape by seed % 3: 0 30000 triangles and squares on a grid; 1 one comb with 1e5 vertices (long
//          vertical teeth); 2 200 polygons of 500 vertices, |coordinates| up to 1e7
// Edge cases:
//   1. the official sample
//   2. a square with flies on all corners, on all sides, inside and just outside
//   3. a fly on the largest vertex of a triangle (every edge has ended there), one just right of it
//   4. a polygon with a vertical side on both sides, flies above and below it at the same x
//   5. a C-shaped polygon, flies and a small triangle in its bay
//   6. a polygon with collinear vertices on a side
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
ll cross(P a, P b, P c) { return (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first); }
int sgn(ll v) { return (v > 0) - (v < 0); }
bool on(P a, P b, P q) { return cross(a, b, q) == 0 && min(a, b) <= q && q <= max(a, b); }
bool touch(P a, P b, P c, P d) {
    if (on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b)) return true;
    return sgn(cross(a, b, c)) * sgn(cross(a, b, d)) < 0 && sgn(cross(c, d, a)) * sgn(cross(c, d, b)) < 0;
}

void print(const vector<P> &f, const vector<vector<P>> &g) {
    string out = to_string(f.size()) + '\n';
    for (auto &[x, y] : f) out += to_string(x) + ' ' + to_string(y) + '\n';
    out += to_string(g.size()) + '\n';
    for (auto &v : g) {
        out += to_string(v.size());
        for (auto &[x, y] : v) out += ' ' + to_string(x) + ' ' + to_string(y);
        out += '\n';
    }
    cout << out;
}

bool edge(int c) {
    switch (c) {
        case 1: print({{0, 0}, {1, 1}, {4, 4}}, {{{-2, -2}, {-3, -3}, {-2, -3}}, {{0, 0}, {2, 0}, {1, 1}}, {{3, 0}, {5, 0}, {4, 6}}}); return true;
        case 2:
            print({{0, 0}, {4, 0}, {4, 4}, {0, 4}, {2, 0}, {4, 2}, {2, 4}, {0, 2}, {2, 2}, {5, 2}, {-1, 2}, {2, 5}, {2, -1}, {4, 5}, {0, -1}, {0, 5}, {4, -1}},
                  {{{0, 0}, {4, 0}, {4, 4}, {0, 4}}});
            return true;
        case 3: print({{6, 3}, {7, 3}, {6, 2}, {6, 4}}, {{{0, 0}, {6, 3}, {1, 5}}}); return true;
        case 4: print({{2, 9}, {2, 1}, {6, 9}, {6, 0}, {2, 5}, {6, 5}, {4, 9}}, {{{2, 3}, {6, 2}, {6, 8}, {2, 7}}}); return true;
        case 5:
            print({{5, 5}, {3, 5}, {8, 5}, {1, 5}, {5, 1}, {5, 9}, {6, 5}, {4, 5}},
                  {{{0, 0}, {9, 0}, {9, 2}, {2, 2}, {2, 8}, {9, 8}, {9, 10}, {0, 10}}, {{4, 4}, {7, 5}, {4, 6}}});
            return true;
        case 6: print({{2, 0}, {1, 0}, {4, 2}, {4, 1}, {3, 3}, {2, 1}}, {{{0, 0}, {2, 0}, {4, 0}, {4, 2}, {4, 4}, {2, 2}}}); return true;
    }
    return false;
}

vector<P> polygon(ll x0, ll y0, ll x1, ll y1, int k) {  // random simple polygon with at most k vertices in the box
    for (;;) {
        set<P> used;
        for (int t = 0; t < k; ++t) used.insert({rnd(x0, x1), rnd(y0, y1)});
        vector<P> v(used.begin(), used.end());
        if (v.size() < 3) continue;
        for (int t = 0; t < 30; ++t) {
            shuffle(v.begin(), v.end(), rng);
            int n = v.size();
            bool ok = true;
            for (int i = 0; i < n && ok; ++i) {
                P a = v[i], b = v[(i + 1) % n], c = v[(i + 2) % n];
                if (on(a, b, c) || on(b, c, a)) ok = false;  // folds back
                for (int j = i + 2; j < n && ok; ++j)
                    if ((j + 1) % n != i) ok = !touch(a, b, v[j], v[(j + 1) % n]);
            }
            if (!ok) continue;
            ll area = 0;
            for (int i = 0; i < n; ++i) area += cross({0, 0}, v[i], v[(i + 1) % n]);
            if (area == 0) continue;
            if (area < 0) reverse(v.begin(), v.end());
            return v;
        }
    }
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<vector<P>> g;
    set<P> f;
    if (mode == "max") {
        const int N = 100000;
        int shape = seed % 3;
        if (shape == 0) {
            for (int i = 0; i < 30000; ++i) {
                ll x = -10000 + 110 * (i % 200), y = -8000 + 110 * (i / 200), r = rnd(20, 100);
                vector<P> v{{x, y}, {x + r, y + rnd(-5, 5)}, {x + r, y + r}};
                if (i % 3 == 0) v.push_back({x, y + r});
                g.push_back(v);
            }
            while ((int)f.size() < N) f.insert({rnd(-10000, 12000), rnd(-8000, 8600)});
        } else if (shape == 1) {
            vector<P> v{{-10000000, -10000000}, {9999800, -10000000}};
            for (int i = 49998; i >= 0; --i) v.push_back({-10000000 + 400 * i + 200, 10000000 - rnd(0, 1000)}), v.push_back({-10000000 + 400 * i, -9000000 + rnd(0, 1000)});
            v.pop_back();
            g.push_back(v);
            while ((int)f.size() < N) f.insert({rnd(-10000000, 10000000), rnd(-10000000, 10000000)});
        } else {
            for (int i = 0; i < 200; ++i) {  // a zigzag ring in a box of 1e6 x 1.9e6
                ll x = -10000000 + 1000000ll * (i % 20), y = -10000000 + 2000000ll * (i / 20);
                vector<P> v;
                for (int j = 0; j < 250; ++j) v.push_back({x + 3900 * j, y + rnd(0, 900000)});
                for (int j = 249; j >= 0; --j) v.push_back({x + 3900 * j, y + rnd(900001, 1900000)});
                g.push_back(v);
            }
            while ((int)f.size() < N) f.insert({rnd(-10000000, 10000000), rnd(-10000000, 10000000)});
        }
    } else {
        int a = rnd(1, 2), b = rnd(1, 2), w = 12 / a, h = 12 / b;
        for (int i = 0; i < a; ++i)
            for (int j = 0; j < b; ++j) g.push_back(polygon(i * w, j * h, i * w + w - 1, j * h + h - 1, rnd(3, 6)));
        int n = rnd(1, 80);
        while ((int)f.size() < n) f.insert({rnd(-1, 12), rnd(-1, 12)});
        shuffle(g.begin(), g.end(), rng);
    }
    vector<P> fl(f.begin(), f.end());
    shuffle(fl.begin(), fl.end(), rng);
    print(fl, g);
    return 0;
}
