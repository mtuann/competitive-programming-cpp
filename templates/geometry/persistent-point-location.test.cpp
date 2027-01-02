// Stress test for persistent-point-location.cpp: every query against an O(m) scan in the order (x, y), queries asked in random
// order after the build. Segments may share ends or end inside another one; queries also on ends and on segments; coordinates up
// to 10^9; node count of a large drawing.
#define main template_demo_main
#include "persistent-point-location.cpp"
#undef main

#include <cassert>

mt19937 rng(20270101);
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }
int sgn(ll v) { return (v > 0) - (v < 0); }

bool conflict(const Seg &s, const Seg &t) {  // crossing or overlap; touching is allowed
    int a = sgn(cross(s.a, s.b, t.a)), b = sgn(cross(s.a, s.b, t.b)), c = sgn(cross(t.a, t.b, s.a)), d = sgn(cross(t.a, t.b, s.b));
    if (a * b < 0 && c * d < 0) return true;
    return a == 0 && b == 0 && max(min(s.a, s.b), min(t.a, t.b)) < min(max(s.a, s.b), max(t.a, t.b));
}

Hit brute(const vector<Seg> &s, const Pt &q) {
    int best = -1;
    for (int i = 0; i < (int)s.size(); ++i) {
        Pt a = min(s[i].a, s[i].b), b = max(s[i].a, s[i].b);
        ll c = cross(a, b, q);
        if (c == 0 && !(q < a) && !(b < q)) return {i, true};
        if (q < a || !(q < b) || c < 0) continue;
        auto higher = [&](int j) {  // at q.x, then by slope
            Pt u = min(s[j].a, s[j].b), v = max(s[j].a, s[j].b);
            __int128 d1 = b.x - a.x, n1 = a.y * d1 + (b.y - a.y) * (__int128)(q.x - a.x);
            __int128 d2 = v.x - u.x, n2 = u.y * d2 + (v.y - u.y) * (__int128)(q.x - u.x);
            if (n1 * d2 != n2 * d1) return n1 * d2 > n2 * d1;
            return (b.y - a.y) * d2 > (v.y - u.y) * d1;
        };
        if (best < 0 || higher(best)) best = i;
    }
    return {best, false};
}

int main() {
    assert(PointLocator({}).below({0, 0}).seg == -1);
    for (int t = 0; t < 4000; ++t) {
        int R = rnd(1, 8), m = rnd(0, 14);
        ll k = t % 5 == 0 ? 1000000000 / (2 * R + 1) : 1;
        vector<Seg> s;
        for (int i = 0; i < 4 * m; ++i) {
            Seg e{{2 * rnd(-R, R), 2 * rnd(-R, R)}, {2 * rnd(-R, R), 2 * rnd(-R, R)}};
            if (e.a == e.b) continue;
            bool ok = true;
            for (auto &f : s) ok = ok && !conflict(e, f);
            if (ok) s.push_back(e);
        }
        for (auto &e : s) e.a.x *= k, e.a.y *= k, e.b.x *= k, e.b.y *= k;
        PointLocator loc(s);
        for (int i = 0; i < 150; ++i) {
            Pt q{k * rnd(-2 * R - 1, 2 * R + 1), k * rnd(-2 * R - 1, 2 * R + 1)};
            Hit h = loc.below(q), b = brute(s, q);
            assert(h.on == b.on);
            if (!b.on) assert(h.seg == b.seg);
            else {
                const Seg &e = s[h.seg];
                Pt lo = min(e.a, e.b), hi = max(e.a, e.b);
                assert(cross(lo, hi, q) == 0 && !(q < lo) && !(hi < q));
            }
        }
    }
    // 20000 long segments with different ends: many are active at once
    const int M = 20000;
    vector<Seg> s;
    for (int i = 0; i < M; ++i) s.push_back({{rnd(-1000000000, -1), 100000 * (i - M / 2)}, {rnd(1, 1000000000), 100000 * (i - M / 2) + 99999}});
    PointLocator loc(s);
    assert(loc.nodes() < 2ull * M * 60);
    for (int i = 0; i < 300; ++i) {
        Pt q{rnd(-1000000000, 1000000000), rnd(-1000000000, 1000000000)};
        Hit h = loc.below(q), b = brute(s, q);
        assert(h.on == b.on && h.seg == b.seg);
    }
    return 0;
}
