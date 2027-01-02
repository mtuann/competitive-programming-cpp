// Stress test for planar-point-location.cpp.
// 1. segments_below against the definition: O(m) per query with the order (x, y) and exact fractions; segments may share ends or
//    end inside another one; strict and normal version; queries also on ends and on segments.
// 2. Subdivision against a different method: cut the plane at every integer x into strips, join the free cells of neighboring
//    strips through the gaps of the vertical lines, and compare the components with the faces: same partition of the query
//    points, same number of faces, same areas, same face above and below each edge. Drawings are disconnected and nested.
// 3. Coordinates up to 10^9 (shifted and scaled copies give the same answers).
#define main template_demo_main
#include "planar-point-location.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <map>
#include <numeric>
#include <random>

mt19937 rng(20270101);
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }
int sgn(ll v) { return (v > 0) - (v < 0); }
bool on_seg(const Seg &s, const Pt &q) {
    return cross(s.a, s.b, q) == 0 && min(s.a, s.b) < q && q < max(s.a, s.b);
}
// true when s and t may not be together: they cross or overlap (touching is allowed when `touch`, else only common ends)
bool conflict(const Seg &s, const Seg &t, bool touch) {
    int a = sgn(cross(s.a, s.b, t.a)), b = sgn(cross(s.a, s.b, t.b)), c = sgn(cross(t.a, t.b, s.a)), d = sgn(cross(t.a, t.b, s.b));
    if (a * b < 0 && c * d < 0) return true;
    if (!touch && (on_seg(s, t.a) || on_seg(s, t.b) || on_seg(t, s.a) || on_seg(t, s.b))) return true;
    if (a == 0 && b == 0) return max(min(s.a, s.b), min(t.a, t.b)) < min(max(s.a, s.b), max(t.a, t.b));
    return false;
}

Hit brute_below(const vector<Seg> &s, const Pt &q, bool strict) {
    int best = -1;
    for (int i = 0; i < (int)s.size(); ++i) {
        Pt a = min(s[i].a, s[i].b), b = max(s[i].a, s[i].b);
        ll c = cross(a, b, q);
        if (!strict && c == 0 && !(q < a) && !(b < q)) return {i, true};
        if (q < a || !(q < b) || c <= 0) continue;  // not met just right of q.x, or not below q
        // height just right of q.x: value at q.x, then slope; exact with fractions of small numbers
        auto higher = [&](int j) {
            Pt u = min(s[j].a, s[j].b), v = max(s[j].a, s[j].b);
            ll d1 = b.x - a.x, n1 = a.y * d1 + (b.y - a.y) * (q.x - a.x), d2 = v.x - u.x, n2 = u.y * d2 + (v.y - u.y) * (q.x - u.x);
            if (n1 * d2 != n2 * d1) return n1 * d2 > n2 * d1;
            return (b.y - a.y) * d2 > (v.y - u.y) * d1;
        };
        if (best < 0 || higher(best)) best = i;
    }
    return {best, false};
}

// Components of the plane minus the drawing, from strips between consecutive integers x. Everything has small integer coordinates.
struct Strips {
    const vector<Seg> &s;
    int X0, X1;
    vector<vector<int>> order;  // segments of strip [x, x + 1], low to high
    vector<int> base, dsu;
    static double y_at(const Seg &e, double x) { return e.a.y + (double)(e.b.y - e.a.y) * (x - e.a.x) / (double)(e.b.x - e.a.x); }
    int find(int v) { return dsu[v] == v ? v : dsu[v] = find(dsu[v]); }
    Strips(const vector<Seg> &segs, int lo, int hi) : s(segs), X0(lo), X1(hi) {
        int cells = 0;
        for (int x = X0; x < X1; ++x) {
            vector<int> o;
            for (int i = 0; i < (int)s.size(); ++i)
                if (s[i].a.x <= x && x + 1 <= s[i].b.x) o.push_back(i);
            sort(o.begin(), o.end(), [&](int i, int j) { return y_at(s[i], x + 0.5) < y_at(s[j], x + 0.5); });
            base.push_back(cells), cells += o.size() + 1;
            order.push_back(o);
        }
        dsu.resize(cells);
        iota(dsu.begin(), dsu.end(), 0);
        for (int x = X0 + 1; x < X1; ++x) {
            vector<double> ys{-1e3, 1e3};
            for (auto &e : s)
                if (e.a.x <= x && x <= e.b.x) {
                    if (e.a.x == e.b.x) ys.push_back(e.a.y), ys.push_back(e.b.y);
                    else ys.push_back(y_at(e, x));
                }
            sort(ys.begin(), ys.end());
            for (size_t k = 0; k + 1 < ys.size(); ++k) {
                if (ys[k + 1] - ys[k] < 1e-9) continue;
                double y = (ys[k] + ys[k + 1]) / 2;
                bool wall = false;
                for (auto &e : s) wall |= e.a.x == x && e.b.x == x && e.a.y < y && y < e.b.y;
                if (!wall) dsu[find(cell(x - 1, x, y))] = find(cell(x, x, y));
            }
        }
    }
    int cell(int strip, double x, double y) {
        int c = base[strip - X0];
        for (int i : order[strip - X0]) c += y_at(s[i], x) < y;
        return c;
    }
    int at(double x, double y) { return find(cell((int)floor(x), x, y)); }
};

long long nested = 0, multi = 0;
void check_subdivision() {
    int R = rnd(1, 7);
    int tries = rnd(1, 40);
    vector<Pt> pts;
    for (int x = 0; x <= R; ++x)
        for (int y = 0; y <= R; ++y)
            if (rng() % 3) pts.push_back({x, y});
    shuffle(pts.begin(), pts.end(), rng);
    int n = pts.size();
    if (n < 2) return;
    vector<Pt> p(n + 1);
    for (int i = 0; i < n; ++i) p[i + 1] = pts[i];
    vector<pair<int, int>> edges;
    vector<Seg> s;  // a < b
    for (int t = 0; t < tries; ++t) {
        int u = rnd(1, n), v = rnd(1, n);
        if (u == v) continue;
        Seg e{min(p[u], p[v]), max(p[u], p[v])};
        bool ok = true;
        for (int w = 1; w <= n; ++w) ok = ok && !on_seg(e, p[w]);
        for (auto &f : s) ok = ok && !conflict(e, f, false);
        if (ok) edges.push_back({u, v}), s.push_back(e);
    }
    Subdivision d(p, edges);
    Strips g(s, -1, R + 1);
    map<int, int> to_comp;  // face -> component, one to one
    map<int, int> to_face;
    auto same = [&](int face, int comp) {
        assert(0 <= face && face < d.faces);
        assert(to_comp.insert({face, comp}).first->second == comp);
        assert(to_face.insert({comp, face}).first->second == face);
    };
    same(0, g.at(-0.5, 0));
    // queries on the grid of step 1/4: everything times 4
    vector<Pt> q, p4(p);
    for (auto &v : p4) v.x *= 4, v.y *= 4;
    Subdivision d4(p4, edges);
    for (int x = -2; x <= 4 * R + 2; ++x)
        for (int y = -2; y <= 4 * R + 2; ++y) q.push_back({x, y});
    vector<int> f = d4.locate(q);
    for (size_t k = 0; k < q.size(); ++k) {
        bool on = false;
        for (auto &e : s) {
            Seg e4{{e.a.x * 4, e.a.y * 4}, {e.b.x * 4, e.b.y * 4}};
            on |= on_seg(e4, q[k]) || e4.a == q[k] || e4.b == q[k];
        }
        assert(on == (f[k] == -1));
        if (!on) same(f[k], g.at(q[k].x / 4.0 + 1e-7, q[k].y / 4.0));
    }
    assert(d.left == d4.left && d.faces == d4.faces);
    // both sides of each edge, every cell, areas
    for (size_t i = 0; i < s.size(); ++i) {
        double mx = (s[i].a.x + s[i].b.x) / 2.0, my = (s[i].a.y + s[i].b.y) / 2.0, dx = s[i].b.x - s[i].a.x, dy = s[i].b.y - s[i].a.y;
        mx += 1e-3 * dx, my += 1e-3 * dy;  // not on a strip border unless vertical
        same(d.left[2 * i], g.at(mx - 1e-6 * dy, my + 1e-6 * dx));
        same(d.left[2 * i + 1], g.at(mx + 1e-6 * dy, my - 1e-6 * dx));
    }
    map<int, double> area;
    for (int x = -1; x <= R; ++x) {
        auto &o = g.order[x + 1];
        for (size_t c = 0; c <= o.size(); ++c) {
            double lo = c ? Strips::y_at(s[o[c - 1]], x + 0.5) : -1e3, hi = c < o.size() ? Strips::y_at(s[o[c]], x + 0.5) : 1e3;
            area[g.find(g.base[x + 1] + c)] += hi - lo;
        }
    }
    assert((int)area.size() == d.faces);
    for (int k = 1; k < d.faces; ++k) assert(fabs(area[to_comp.at(k)] * 2 - d.area2[k]) < 1e-6);
    assert(d.area2.size() == (size_t)d.faces && d.area2[0] == 0);
    vector<int> comp(n + 1);
    iota(comp.begin(), comp.end(), 0);
    auto find = [&](int v) {
        while (comp[v] != v) v = comp[v];
        return v;
    };
    int C = n;
    for (auto [u, v] : edges)
        if (find(u) != find(v)) comp[find(u)] = find(v), --C;
    assert(n - (int)edges.size() + d.faces == C + 1);  // Euler
    int pieces = 0;
    for (int v = 1; v <= n; ++v) pieces += find(v) == v && any_of(edges.begin(), edges.end(), [&](auto e) { return find(e.first) == v; });
    multi += pieces > 1;
    // large coordinates: an affine copy in the box |x|, |y| <= 10^9
    ll k = 2000000000 / R;
    vector<Pt> big(p);
    for (auto &v : big) v.x = v.x * k - 1000000000, v.y = v.y * k - 1000000000;
    Subdivision db(big, edges);
    assert(db.left == d.left);
    for (int w = 1; w < d.faces; ++w) assert((__int128)d.area2[w] * k * k == db.area2[w]);
}

void check_below() {
    int R = rnd(1, 8), m = rnd(0, 14);
    vector<Seg> s;
    for (int t = 0; t < 4 * m; ++t) {
        Seg e{{rnd(0, R), rnd(0, R)}, {rnd(0, R), rnd(0, R)}};
        if (e.a == e.b) continue;
        bool ok = true;
        for (auto &f : s) ok = ok && !conflict(e, f, true);
        if (ok) s.push_back(e);
    }
    for (auto &e : s) e.a.x *= 2, e.a.y *= 2, e.b.x *= 2, e.b.y *= 2;
    vector<Pt> q;
    for (int x = -1; x <= 2 * R + 1; ++x)
        for (int y = -1; y <= 2 * R + 1; ++y) q.push_back({x, y});
    shuffle(q.begin(), q.end(), rng);
    for (bool strict : {false, true}) {
        vector<Hit> h = segments_below(s, q, strict);
        for (size_t k = 0; k < q.size(); ++k) {
            Hit b = brute_below(s, q[k], strict);
            if (strict) {
                assert(h[k].seg == b.seg);
                continue;
            }
            assert(h[k].on == b.on);
            if (!b.on) assert(h[k].seg == b.seg);
            else {
                const Seg &e = s[h[k].seg];
                assert(on_seg(e, q[k]) || e.a == q[k] || e.b == q[k]);
            }
        }
    }
}

int main() {
    assert(segments_below({}, {{0, 0}})[0].seg == -1);
    for (int t = 0; t < 3000; ++t) check_below();
    for (int t = 0; t < 2500; ++t) check_subdivision();
    assert(multi > 300);  // many disconnected drawings
    // rings in rings: a square with a square inside, three levels, and a tree in the middle
    vector<Pt> p{{0, 0}};
    vector<pair<int, int>> e;
    for (int k = 0; k < 3; ++k) {
        int b = p.size(), r = 9 - 3 * k;
        p.push_back({-r, -r}), p.push_back({r, -r}), p.push_back({r, r}), p.push_back({-r, r});
        for (int i = 0; i < 4; ++i) e.push_back({b + i, b + (i + 1) % 4});
    }
    p.push_back({0, 0}), p.push_back({1, 1});
    e.push_back({13, 14});
    Subdivision d(p, e);
    assert(d.faces == 4);
    vector<int> f = d.locate({{-10, 0}, {-8, 0}, {-5, 0}, {-2, 0}, {0, 1}, {0, 0}, {9, 4}, {0, 20}});
    assert(f[0] == 0 && f[7] == 0 && f[3] == f[4] && f[5] == -1 && f[6] == -1);
    assert(d.area2[f[1]] == 2 * (18 * 18 - 12 * 12) && d.area2[f[2]] == 2 * (144 - 36) && d.area2[f[3]] == 72);
    // a stack of single edges inside a square, the top one first in the input: each walk needs the face of the one below it
    p = {{0, 0}, {-9, -9}, {9, -9}, {9, 9}, {-9, 9}};
    e.clear();
    for (int k = 0; k < 5; ++k) {
        p.push_back({-k, 6 - 2 * k}), p.push_back({5, 6 - 2 * k});  // the top one starts last
        e.push_back({5 + 2 * k, 6 + 2 * k});
    }
    for (int i = 0; i < 4; ++i) e.push_back({1 + i, 1 + (i + 1) % 4});
    Subdivision stack(p, e);
    assert(stack.faces == 2);
    for (int k = 0; k < 10; ++k) assert(stack.left[k] == 1);
    return 0;
}
