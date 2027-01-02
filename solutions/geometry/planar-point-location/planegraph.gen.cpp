// Test generator for Luogu P4073: a connected plane drawing with straight edges and weights, then queries with two points that are
// multiples of 0.5 and not on the drawing. (The statement has n, m, q >= 5; small cases may have fewer.)
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 9 points on a grid of side 2..6 (or the same grid scaled by 2), a random spanning tree of a random triangulation
//          plus random other edges of it, weights 1..5, 12 queries
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    about 1e5 edges and 1e5 queries, shape by seed % 4: 0 the unit grid 223 x 223; 1 a grid of distorted cells of size about
//          44000 in the full box; 2 a zigzag of 1e5 long edges between the left and the right border (all active at once); 3 a path
//          of 1e5 - 1 edges (one face)
// Edge cases:
//   1. the official sample
//   2. a path of vertical edges: no bounded face, every answer is -1
//   3. a triangle with a dead-end edge inside (the same face on both sides); query points with the x of a vertex
//   4. two triangles that share only a vertex: both bounded, but the only way is through the outer face: -1
//   5. both points in the same face (0), in the outer face twice (-1), and one of each
//   6. a square with a smaller square inside, joined by one edge; query points above and below the inner square
//   7. a fan of 5 triangles around a vertex; query points with the x and with the y of the center
//   8. weights 1e9 and coordinates 0 and 1e7
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using ll = long long;
using P = pair<ll, ll>;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
struct E {
    int u, v, h;
};
ll cross(P a, P b, P c) { return (b.first - a.first) * (c.second - a.second) - (b.second - a.second) * (c.first - a.first); }
int sgn(ll v) { return (v > 0) - (v < 0); }
bool inside(P a, P b, P q) { return cross(a, b, q) == 0 && min(a, b) < q && q < max(a, b); }

string half(ll v) { return to_string(v / 2) + (v % 2 ? ".5" : ""); }  // v >= 0 is twice the coordinate
void print(const vector<P> &p, const vector<E> &e, const vector<P> &q) {  // q: doubled coordinates, two per query
    string out = to_string(p.size()) + ' ' + to_string(e.size()) + '\n';
    for (auto &[x, y] : p) out += to_string(x) + ' ' + to_string(y) + '\n';
    for (auto &f : e) out += to_string(f.u) + ' ' + to_string(f.v) + ' ' + to_string(f.h) + '\n';
    out += to_string(q.size() / 2) + '\n';
    for (size_t i = 0; i < q.size(); i += 2)
        out += half(q[i].first) + ' ' + half(q[i].second) + ' ' + half(q[i + 1].first) + ' ' + half(q[i + 1].second) + '\n';
    cout << out;
}

bool edge(int c) {
    switch (c) {
        case 1:
            print({{1, 1}, {1, 2}, {1, 3}, {2, 1}, {2, 2}, {2, 3}, {3, 1}, {3, 2}, {3, 3}},
                  {{1, 2, 10}, {2, 3, 10}, {3, 6, 10}, {6, 9, 10}, {9, 8, 10}, {8, 7, 10}, {7, 4, 10}, {4, 1, 10}, {2, 5, 3}, {5, 8, 2}, {5, 6, 4}, {4, 5, 1}},
                  {{3, 3}, {5, 5}, {3, 5}, {5, 3}, {1, 1}, {3, 3}});
            return true;
        case 2: print({{2, 0}, {2, 1}, {2, 3}, {2, 4}, {2, 7}}, {{1, 2, 1}, {2, 3, 1}, {4, 3, 2}, {4, 5, 2}}, {{3, 3}, {5, 3}, {4, 15}, {1, 0}}); return true;
        case 3:
            print({{0, 0}, {8, 0}, {4, 8}, {4, 3}}, {{1, 2, 4}, {2, 3, 5}, {3, 1, 6}, {3, 4, 7}},
                  {{8, 2}, {7, 9}, {9, 9}, {7, 9}, {8, 2}, {8, 17}, {8, 5}, {9, 2}});
            return true;
        case 4:
            print({{0, 0}, {0, 4}, {4, 2}, {8, 0}, {8, 4}}, {{1, 2, 1}, {2, 3, 1}, {3, 1, 1}, {3, 4, 1}, {4, 5, 1}, {5, 3, 1}},
                  {{2, 4}, {14, 4}, {2, 4}, {1, 3}, {8, 2}, {8, 6}});
            return true;
        case 5:
            print({{0, 0}, {4, 0}, {4, 4}, {0, 4}, {2, 4}}, {{1, 2, 3}, {2, 3, 3}, {3, 5, 3}, {5, 4, 3}, {4, 1, 3}, {1, 5, 9}},
                  {{6, 1}, {7, 7}, {10, 1}, {3, 11}, {1, 7}, {11, 1}, {1, 7}, {7, 1}});
            return true;
        case 6:
            print({{0, 0}, {9, 0}, {9, 9}, {0, 9}, {3, 3}, {6, 3}, {6, 6}, {3, 6}},
                  {{1, 2, 7}, {2, 3, 7}, {3, 4, 7}, {4, 1, 7}, {5, 6, 2}, {6, 7, 3}, {7, 8, 4}, {8, 5, 5}, {1, 5, 1}},
                  {{9, 15}, {9, 3}, {9, 15}, {9, 9}, {3, 9}, {15, 9}, {9, 9}, {19, 9}, {12, 1}, {12, 17}});
            return true;
        case 7:
            print({{5, 5}, {5, 0}, {9, 3}, {8, 9}, {2, 9}, {0, 3}},
                  {{1, 2, 1}, {1, 3, 2}, {1, 4, 3}, {1, 5, 4}, {1, 6, 5}, {2, 3, 9}, {3, 4, 9}, {4, 5, 9}, {5, 6, 9}, {6, 2, 9}},
                  {{10, 15}, {11, 3}, {9, 3}, {11, 3}, {10, 17}, {5, 10}, {15, 10}, {5, 10}, {15, 10}, {10, 20}});
            return true;
        case 8:
            print({{0, 0}, {10000000, 0}, {10000000, 10000000}, {0, 10000000}, {9999999, 1}},
                  {{1, 2, 1000000000}, {2, 3, 1000000000}, {3, 4, 1000000000}, {4, 1, 1000000000}, {1, 5, 999999999}, {5, 3, 1000000000}, {2, 5, 1}},
                  {{1, 2}, {19999999, 3}, {19999999, 3}, {19999997, 1}, {19999997, 1}, {20000000, 20000001}});
            return true;
    }
    return false;
}

void small() {
    int n = rnd(3, 9);
    ll r = rnd(2, 6), k = rnd(1, 2);
    vector<P> p;
    while ((int)p.size() < min<ll>(n, (r + 1) * (r + 1))) {
        P q{k * rnd(0, r), k * rnd(0, r)};
        if (find(p.begin(), p.end(), q) == p.end()) p.push_back(q);
    }
    n = p.size();
    vector<pair<int, int>> all, tri;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) all.push_back({i, j});
    shuffle(all.begin(), all.end(), rng);
    for (auto [i, j] : all) {
        bool ok = true;
        for (auto &w : p) ok = ok && !inside(p[i], p[j], w);
        for (auto [a, b] : tri)
            if (sgn(cross(p[i], p[j], p[a])) * sgn(cross(p[i], p[j], p[b])) < 0 && sgn(cross(p[a], p[b], p[i])) * sgn(cross(p[a], p[b], p[j])) < 0) ok = false;
        if (ok) tri.push_back({i, j});
    }
    vector<int> c(n);
    iota(c.begin(), c.end(), 0);
    int keep = rnd(0, 4);
    vector<E> e;
    for (auto [i, j] : tri) {
        bool tree = c[i] != c[j];
        if (tree) {
            int from = c[i], to = c[j];
            for (int &v : c)
                if (v == from) v = to;
        }
        if (tree || rnd(0, 3) < keep) {
            int u = i + 1, v = j + 1;
            if (rnd(0, 1)) swap(u, v);
            e.push_back({u, v, (int)rnd(1, 5)});
        }
    }
    shuffle(e.begin(), e.end(), rng);
    vector<P> q;
    while (q.size() < 24) {
        P t{rnd(0, 2 * k * r + 1), rnd(0, 2 * k * r + 1)};
        bool ok = true;
        for (auto &f : e) {
            P a{2 * p[f.u - 1].first, 2 * p[f.u - 1].second}, b{2 * p[f.v - 1].first, 2 * p[f.v - 1].second};
            ok = ok && !inside(a, b, t) && a != t && b != t;
        }
        if (ok) q.push_back(t);
    }
    print(p, e, q);
}

void big(int shape) {
    const int Q = 100000;
    vector<P> p, q;
    vector<E> e;
    auto h = [&] { return (int)rnd(1, 1000000000); };
    if (shape <= 1) {
        const int s = 223;  // 224^2 vertices, 2 * 223 * 224 = 99904 edges
        const ll w = shape ? 44000 : 1;
        for (int i = 0; i <= s; ++i)
            for (int j = 0; j <= s; ++j) {
                P v{i * w, j * w};
                if (shape) v.first += rnd(0, 9000), v.second += rnd(0, 9000);
                p.push_back(v);
                int id = p.size();
                if (j) e.push_back({id, id - 1, h()});
                if (i) e.push_back({id - s - 1, id, h()});
            }
        for (int k = 0; k < 2 * Q; ++k) {
            ll i = rnd(0, s - 1), j = rnd(0, s - 1);
            if (shape) q.push_back({2 * i * w + rnd(18002, 2 * w - 2), 2 * j * w + rnd(18002, 2 * w - 2)});  // inside the cell
            else q.push_back({2 * i + 1, 2 * j + 1});
        }
    } else if (shape == 2) {
        const int N = 50000;  // left and right points alternate; consecutive ones are joined, and so are neighbors on a border
        for (int i = 0; i < N; ++i) p.push_back({i % 2 ? 10000000 : 0, 200ll * i});
        for (int i = 2; i <= N; ++i) {
            e.push_back({i - 1, i, h()});
            if (i > 2) e.push_back({i - 2, i, h()});
        }
        while ((int)q.size() < 2 * Q) {
            int i = rnd(0, N - 3);
            P a = p[i], b = p[i + 1], c = p[i + 2];
            P t{rnd(1, 19999999), 2 * a.second + rnd(1, 799)};
            auto dbl = [](P v) { return P{2 * v.first, 2 * v.second}; };
            int x = sgn(cross(dbl(a), dbl(b), t)), y = sgn(cross(dbl(b), dbl(c), t)), z = sgn(cross(dbl(c), dbl(a), t));
            if (x == y && y == z && x != 0) q.push_back(t);
        }
    } else {
        for (int i = 0; i < Q; ++i) p.push_back({100 * i + rnd(0, 99), rnd(0, 10000000)});
        for (int i = 1; i < Q; ++i) e.push_back({i, i + 1, h()});
        while ((int)q.size() < 2 * Q) q.push_back({2 * rnd(0, 9999999) + 1, 2 * rnd(0, 9999999) + 1});
        // a point on the path would need its edge to pass exactly through it: check
        for (auto &t : q) {
            size_t i = t.first / 200;
            for (size_t k = i ? i - 1 : 0; k + 1 < p.size() && k <= i + 1; ++k)
                while (cross({2 * p[k].first, 2 * p[k].second}, {2 * p[k + 1].first, 2 * p[k + 1].second}, t) == 0) t.second = 2 * rnd(0, 9999999) + 1;
        }
    }
    print(p, e, q);
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") big(seed % 4);
    else small();
    return 0;
}
