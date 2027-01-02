// Test generator for UVa 12310: plane drawings in which every edge has different regions on its two sides, labels in different
// regions, labels and queries at least 1e-4 away from every edge. Like the official sample, a drawing may have several components.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1..2 cases: 1..4 triangulations of 3..6 points each, in boxes that may be inside a face of another one, some edges deleted;
//          labels in a random subset of the regions; 12 queries with up to 4 decimals
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    10 cases with n = 1e4, m up to 3e4, q = 1e5, shape by seed % 3: 0 a distorted grid with diagonals; 1 a zigzag of long edges
//          between x = -1e6 and x = 1e6; 2 2500 squares, each inside the one before (a chain of nested components)
// Edge cases:
//   1. the official sample (one triangle floats inside a region)
//   2. a square in a square, a query directly above the inner one and one below it
//   3. two inner squares one above the other in a big one (the upper one, first in the input, is located through the lower one)
//   4. queries 0.0001 away from a vertical, a horizontal and a slanted edge; a small triangle that starts later and
//      higher than the left end of the long slanted edge, but below the edge
//   5. queries with the x of a vertex: above it, below it, and next to it
//   6. only the outer region has a label; the other regions print 0
//   7. corners of the box |x|, |y| = 1e6 with queries close to them, and one 600 above the lower side (its product overflows long long)
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using ll = long long;
using P = pair<ll, ll>;
using D = pair<double, double>;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
ll cross(P a, P b, P c) { return (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first); }
int sgn(ll v) { return (v > 0) - (v < 0); }
bool inside(P a, P b, P q) { return cross(a, b, q) == 0 && min(a, b) < q && q < max(a, b); }
using E = vector<pair<int, int>>;

void num(double v) {
    char b[40];
    snprintf(b, sizeof b, "%.4f", v);
    string s = b;
    while (s.back() == '0') s.pop_back();
    if (s.back() == '.') s.pop_back();
    if (s == "-0") s = "0";
    fputs(s.c_str(), stdout);
}
void print(const vector<P> &p, const E &e, const vector<D> &label, const vector<D> &q) {
    printf("%zu %zu %zu %zu\n", p.size(), e.size(), label.size(), q.size());
    for (auto &[x, y] : p) printf("%lld %lld\n", x, y);
    for (auto &[u, v] : e) printf("%d %d\n", u, v);
    for (auto *l : {&label, &q})
        for (auto &[x, y] : *l) num(x), putchar(' '), num(y), putchar('\n');
}
void square(vector<P> &p, E &e, ll x0, ll y0, ll x1, ll y1) {
    int b = p.size() + 1;
    p.push_back({x0, y0}), p.push_back({x1, y0}), p.push_back({x1, y1}), p.push_back({x0, y1});
    for (int i = 0; i < 4; ++i) e.push_back({b + i, b + (i + 1) % 4});
}

bool edge(int c) {
    vector<P> p;
    E e;
    switch (c) {
        case 1:
            print({{0, 0}, {30, 0}, {40, 0}, {60, 0}, {60, 50}, {0, 50}, {20, 40}, {10, 10}, {30, 10}, {30, 20}, {40, 20}, {50, 30}, {50, 40}, {30, 40}},
                  {{1, 2}, {2, 9}, {9, 8}, {8, 7}, {7, 9}, {9, 10}, {10, 11}, {11, 3}, {3, 4}, {4, 5}, {5, 6}, {6, 1}, {12, 13}, {13, 14}, {14, 12}, {2, 3}},
                  {{20, 20}, {10, 20}, {35, 10}, {45, 39}, {1, 60}}, {{28, 11}, {29, 14}, {34, 7}, {40, 38}, {70, 1}});
            return true;
        case 2:
            square(p, e, 0, 0, 10, 10), square(p, e, 3, 3, 7, 7);
            print(p, e, {{1, 1}, {5, 5}, {-3, 4}}, {{5, 8}, {5, 2}, {5, 6}, {5, 11}, {5, -1}, {8, 5}});
            return true;
        case 3:
            square(p, e, 4, 6, 9, 8), square(p, e, 3, 2, 8, 4), square(p, e, 0, 0, 10, 10);
            print(p, e, {{1, 1}, {5, 3}, {5, 7}}, {{5, 9}, {5, 5}, {5, 1}, {6.5, 7.5}, {8.5, 7}, {2.5, 3}, {20, 20}});
            return true;
        case 4:
            p = {{0, 0}, {1000, 0}, {1000, 777}, {600, 100}, {900, 100}, {900, 200}}, e = {{1, 2}, {2, 3}, {3, 1}, {4, 5}, {5, 6}, {6, 4}};
            print(p, e, {{999, 1}, {-5, -5}, {890, 110}}, {{999.9999, 300}, {1000.0001, 300}, {500, 0.0001}, {500, -0.0001}, {500, 388.4998}, {500, 388.5002}, {700, 110}, {800, 300}, {800, 50}, {800, 900}});
            return true;
        case 5:
            p = {{0, 0}, {4, -3}, {8, 0}, {4, 5}, {4, 1}}, e = {{1, 2}, {2, 3}, {3, 4}, {4, 1}, {1, 5}, {5, 3}, {5, 4}};
            print(p, e, {{3, 2}, {5, 2}, {4, 0}}, {{4, 0.5}, {4, 5.5}, {4, -2}, {4, -4}, {3.9999, 3}, {4.0001, 3}, {0, 1}, {8, -1}});
            return true;
        case 6:
            square(p, e, 0, 0, 4, 4), e.push_back({1, 3});
            print(p, e, {{9, 9}}, {{1, 3}, {3, 1}, {-1, 2}, {2, 7}});
            return true;
        case 7:
            square(p, e, -1000000, -1000000, 1000000, 1000000), e.push_back({1, 3});
            print(p, e, {{-1, 1}, {1, -1}}, {{-999999.9999, -999999.9997}, {-999999.9997, -999999.9999}, {999999.9999, 999999.9995}, {999999.9995, 999999.9999}, {0.0002, 0}, {0.5, -999400}});
            return true;
    }
    return false;
}

// adds a triangulation of k random points of the box, then deletes edges as long as every edge keeps two different sides
void component(vector<P> &p, E &e, ll x0, ll y0, ll x1, ll y1, int k) {
    int b = p.size();
    for (;;) {
        p.resize(b);
        while ((int)p.size() < b + k) {
            P q{rnd(x0, x1), rnd(y0, y1)};
            if (find(p.begin() + b, p.end(), q) == p.end()) p.push_back(q);
        }
        bool flat = true;
        for (int i = b + 2; i < b + k; ++i) flat = flat && cross(p[b], p[b + 1], p[i]) == 0;
        if (!flat) break;
    }
    E all, t;
    for (int i = b; i < b + k; ++i)
        for (int j = i + 1; j < b + k; ++j) all.push_back({i, j});
    shuffle(all.begin(), all.end(), rng);
    for (auto [i, j] : all) {
        bool ok = true;
        for (int w = b; w < b + k; ++w) ok = ok && !inside(p[i], p[j], p[w]);
        for (auto [u, v] : t)
            if (sgn(cross(p[i], p[j], p[u])) * sgn(cross(p[i], p[j], p[v])) < 0 && sgn(cross(p[u], p[v], p[i])) * sgn(cross(p[u], p[v], p[j])) < 0) ok = false;
        if (ok) t.push_back({i, j});
    }
    auto connected = [&](const E &g, int skip) {
        vector<int> c(k);
        iota(c.begin(), c.end(), 0);
        int parts = k;
        for (int i = 0; i < (int)g.size(); ++i) {
            int u = c[g[i].first - b], v = c[g[i].second - b];
            if (i == skip || u == v) continue;
            for (int &w : c)
                if (w == u) w = v;
            --parts;
        }
        return parts == 1;
    };
    for (int tries = rnd(0, 6); tries > 0; --tries) {
        E g = t;
        g.erase(g.begin() + rnd(0, g.size() - 1));
        bool ok = true;
        for (int i = 0; i < (int)g.size(); ++i) ok = ok && connected(g, i);  // no bridge
        if (ok) t = g;
    }
    for (auto [i, j] : t) e.push_back({i + 1, j + 1});
}

double dist(P a, P b, D q) {
    double dx = b.first - a.first, dy = b.second - a.second, t = ((q.first - a.first) * dx + (q.second - a.second) * dy) / (dx * dx + dy * dy);
    t = max(0.0, min(1.0, t));
    return hypot(q.first - a.first - t * dx, q.second - a.second - t * dy);
}

void small() {
    vector<P> p;
    E e;
    int kind = rnd(0, 3);
    component(p, e, 0, 0, 12, 12, rnd(3, 6));
    if (kind == 1) component(p, e, 13, 0, 20, 12, rnd(3, 5));
    if (kind >= 2) {  // everything inside a big square, perhaps with a second piece above
        if (kind == 3) component(p, e, 0, 13, 12, 18, rnd(3, 5));
        square(p, e, -3, -2, 21, 20);
    }
    // regions: walk around the faces with angles in double (small numbers), then parity of every walk with positive area
    int H = 2 * e.size();
    auto from = [&](int h) { return h % 2 ? e[h / 2].second : e[h / 2].first; };
    auto at = [&](int h) { return p[from(h) - 1]; };
    vector<int> used(H, 0);
    vector<vector<P>> walks;
    for (int b = 0; b < H; ++b) {
        vector<P> w;
        for (int h = b; !used[h];) {
            used[h] = 1, w.push_back(at(h));
            int best = -1;
            double turn = 10;
            P v = at(h ^ 1);
            double back = atan2(at(h).second - v.second, at(h).first - v.first);
            for (int g = 0; g < H; ++g) {
                if (from(g) != from(h ^ 1) || g == (h ^ 1)) continue;
                double a = back - atan2(at(g ^ 1).second - v.second, at(g ^ 1).first - v.first);
                while (a <= 1e-12) a += 2 * acos(-1.0);
                if (a < turn) turn = a, best = g;
            }
            h = best;
        }
        ll area = 0;
        for (size_t i = 0; i < w.size(); ++i) area += cross({0, 0}, w[i], w[(i + 1) % w.size()]);
        if (area > 0) walks.push_back(w);
    }
    auto sign = [&](D q) {  // which walks are around q
        string r;
        for (auto &w : walks) {
            bool in = false;
            for (size_t i = 0; i < w.size(); ++i) {
                D a = w[i], b = w[(i + 1) % w.size()];
                if ((a.second > q.second) != (b.second > q.second) && a.first + (q.second - a.second) * (b.first - a.first) / (b.second - a.second) > q.first) in = !in;
            }
            r += in ? '1' : '0';
        }
        return r;
    };
    auto point = [&] {
        for (;;) {
            ll k = rng() % 2 ? 2 : 10000;
            D q{rnd(-5 * k, 23 * k) / (double)k, rnd(-5 * k, 22 * k) / (double)k};
            bool ok = true;
            for (auto [u, v] : e) ok = ok && dist(p[u - 1], p[v - 1], q) > 2e-4;
            if (ok) return q;
        }
    };
    vector<D> label, q;
    vector<string> seen;
    int want = rnd(1, 8);
    for (int t = 0; t < 60 && (int)label.size() < want; ++t) {
        D a = point();
        string s = sign(a);
        if (find(seen.begin(), seen.end(), s) == seen.end()) seen.push_back(s), label.push_back(a);
    }
    for (int i = 0; i < 12; ++i) q.push_back(point());
    print(p, e, label, q);
}

void big(int shape) {
    vector<P> p;
    E e;
    vector<D> label, q;
    const int Q = 100000;
    vector<D> spots;  // one point per region
    auto center = [&](int a, int b, int c) {
        spots.push_back({(p[a - 1].first + p[b - 1].first + p[c - 1].first) / 3.0, (p[a - 1].second + p[b - 1].second + p[c - 1].second) / 3.0});
    };
    if (shape == 0) {
        for (int i = 0; i < 100; ++i)
            for (int j = 0; j < 100; ++j) {
                p.push_back({-990000 + 20000 * i + rnd(-4000, 4000), -990000 + 20000 * j + rnd(-4000, 4000)});
                int v = p.size();
                if (j) e.push_back({v - 1, v});
                if (i) e.push_back({v, v - 100});
                if (i && j) e.push_back({v - 101, v}), center(v - 101, v, v - 1), center(v - 101, v, v - 100);
            }
    } else if (shape == 1) {
        for (int i = 1; i <= 10000; ++i) {
            p.push_back({i % 2 ? -1000000 : 1000000, -1000000 + 200 * (i - 1)});
            if (i > 1) e.push_back({i - 1, i});
            if (i > 2) e.push_back({i, i - 2}), center(i - 2, i - 1, i);
        }
    } else {
        for (int i = 0; i < 2500; ++i) {
            ll r = 1000000 - 399 * i;
            square(p, e, -r, -r, r, r);
            spots.push_back({rnd(-r + 400, r - 400) + 0.5, (i % 2 ? r : -r) + (i % 2 ? -200 : 200)});
        }
    }
    shuffle(spots.begin(), spots.end(), rng);
    for (size_t i = 0; i < spots.size() && i < 20000; ++i) label.push_back(spots[i]);
    for (int i = 0; i < Q; ++i) {
        D c = spots[rng() % spots.size()];
        q.push_back({c.first + rnd(-9999, 9999) / 10000.0, c.second + rnd(-9999, 9999) / 10000.0});
    }
    print(p, e, label, q);
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        if (!edge((int)seed)) return 3;
    } else if (mode == "max") {
        for (int t = 0; t < 10; ++t) big(seed % 3);
    } else {
        for (int t = rnd(1, 2); t > 0; --t) small();
    }
    puts("0 0 0 0");
    return 0;
}
