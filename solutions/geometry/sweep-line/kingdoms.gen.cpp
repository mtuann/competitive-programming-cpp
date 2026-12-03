// Test generator for VNOJ KINGDOMS (convex kingdoms given clockwise, pairwise disjoint boundaries,
// nested; one kingdom contains all others; total vertices < 33333, Q < 22222, |coordinates| <
// 999999999; no house on a border).
// Input: "N Q", N lines "k x1 y1 ... xk yk", Q lines "x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  at most 8 kingdoms and 8 houses; coordinates by seed % 2: 0 a box of side <= 40 (many
//          houses share an x with a vertex: sweep event ties), 1 a box of side ~ 2 * 10^9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    total vertices up to 33332, Q = 22221, coordinates up to 999999998; shape by seed % 3:
//          0 a random laminar family, 1 a chain of thousands of nested kingdoms (deep ancestor
//          climbs), 2 a root with thousands of small sibling kingdoms
// Every kingdom is built inside a box: a cut-corner rectangle (4..8 vertices), a "diamond" with one
// vertex per side, a triangle, or (for leaves) the convex hull of random points. Children live in
// disjoint sub-boxes of the parent's inner box and are kept only if all their vertices are strictly
// inside the parent (checked exactly), so boundaries never touch. Kingdom numbers are shuffled.
// Houses are random points strictly inside the outer kingdom and on no border (checked exactly).
// Edge cases:
//   1. the statement sample (answers 1 4 2)
//   2. a single kingdom, houses inside
//   3. two nested squares, houses on the x of a vertex (event ties at equal x)
//   4. a vertical edge right of a house and triangles sharing x-extents
//   5. precision: a house 1 / 1999999987 (~5e-10) above a long edge at y ~ 10^9 (doubles say "on it")
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef long long ll;
typedef __int128 i128;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

struct P { ll x, y; };
struct Box { ll x1, y1, x2, y2; };
struct Node {
    vector<P> poly;  // counter-clockwise
    Box box;         // bounding box of poly
    vector<int> kids;
};

vector<Node> nodes;
ll vertex_budget;

i128 cross(P a, P b, P c) { return (i128)(b.x - a.x) * (c.y - a.y) - (i128)(b.y - a.y) * (c.x - a.x); }

// 1 strictly inside, 0 on the border, -1 outside (poly counter-clockwise, strictly convex).
int locate(const vector<P> &poly, P q) {
    int k = poly.size();
    bool border = false;
    for (int i = 0; i < k; ++i) {
        i128 c = cross(poly[i], poly[(i + 1) % k], q);
        if (c < 0) return -1;
        if (c == 0) border = true;
    }
    return border ? 0 : 1;
}

vector<P> hull(vector<P> pts) {
    sort(pts.begin(), pts.end(), [](P a, P b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });
    vector<P> h;
    for (int pass = 0; pass < 2; ++pass) {
        size_t start = h.size();
        for (P p : pts) {
            while (h.size() >= start + 2 && cross(h[h.size() - 2], h.back(), p) <= 0) h.pop_back();
            h.push_back(p);
        }
        h.pop_back();
        reverse(pts.begin(), pts.end());
    }
    return h;
}

// Builds a convex polygon (counter-clockwise) inside b and the inner box where children may go.
vector<P> make_poly(Box b, bool leaf, bool chain, Box &inner, bool &has_inner) {
    ll w = b.x2 - b.x1, h = b.y2 - b.y1;
    int kind = chain ? 0 : rnd(0, leaf ? 3 : 2);
    has_inner = false;
    if (kind == 0) {  // cut-corner rectangle
        ll cm = rnd(0, max(0LL, min(w, h) / 3));
        if (chain || rnd(0, 2) == 0) cm = min(cm, 2LL);
        ll c[4];
        for (ll &v : c) v = rnd(0, cm);
        vector<P> p;
        P corner[4] = {{b.x1, b.y1}, {b.x2, b.y1}, {b.x2, b.y2}, {b.x1, b.y2}};
        int dx[4][2] = {{0, 1}, {-1, 0}, {0, -1}, {1, 0}};  // direction to the previous / next corner
        int dy[4][2] = {{1, 0}, {0, 1}, {-1, 0}, {0, -1}};
        for (int i = 0; i < 4; ++i) {
            if (c[i] == 0) { p.push_back(corner[i]); continue; }
            p.push_back({corner[i].x + dx[i][0] * c[i], corner[i].y + dy[i][0] * c[i]});
            p.push_back({corner[i].x + dx[i][1] * c[i], corner[i].y + dy[i][1] * c[i]});
        }
        inner = {b.x1 + cm + 1, b.y1 + cm + 1, b.x2 - cm - 1, b.y2 - cm - 1};
        has_inner = true;
        return p;
    }
    if (kind == 1) {  // one vertex on each side, in its middle third
        P bottom{rnd(b.x1 + w / 3, b.x2 - w / 3), b.y1}, right{b.x2, rnd(b.y1 + h / 3, b.y2 - h / 3)};
        P top{rnd(b.x1 + w / 3, b.x2 - w / 3), b.y2}, left{b.x1, rnd(b.y1 + h / 3, b.y2 - h / 3)};
        inner = {b.x1 + w / 4 + 1, b.y1 + h / 4 + 1, b.x2 - w / 4 - 1, b.y2 - h / 4 - 1};
        has_inner = true;
        return {bottom, right, top, left};
    }
    if (kind == 2) {  // triangle with a flat bottom
        P apex{rnd(b.x1 + w / 3, b.x2 - w / 3), b.y2};
        inner = {b.x1 + w / 3 + 1, b.y1 + 1, b.x2 - w / 3 - 1, b.y1 + h / 3 - 1};
        has_inner = true;
        return {{b.x1, b.y1}, {b.x2, b.y1}, apex};
    }
    vector<P> pts;
    int cnt = rnd(3, 12);
    for (int i = 0; i < cnt; ++i) pts.push_back({rnd(b.x1, b.x2), rnd(b.y1, b.y2)});
    vector<P> hl = hull(pts);
    if (hl.size() < 3) return {{b.x1, b.y1}, {b.x2, b.y1}, {b.x1, b.y2}};
    return hl;
}

// shape: 0 random, 1 chain, 2 wide root
void build(Box root, int shape, ll max_nodes) {
    vector<pair<int, Box>> todo;  // (node, inner box) waiting for children
    auto add = [&](Box b, bool leaf, int parent) -> int {
        Box inner;
        bool has_inner;
        vector<P> p = make_poly(b, leaf, shape == 1, inner, has_inner);
        if ((ll)p.size() > vertex_budget) return -1;
        for (size_t i = 0; i < p.size(); ++i)  // strictly convex, counter-clockwise
            if (cross(p[i], p[(i + 1) % p.size()], p[(i + 2) % p.size()]) <= 0) return -1;
        if (parent >= 0)
            for (P v : p)
                if (locate(nodes[parent].poly, v) != 1) return -1;
        Box bb{p[0].x, p[0].y, p[0].x, p[0].y};
        for (P v : p) bb = {min(bb.x1, v.x), min(bb.y1, v.y), max(bb.x2, v.x), max(bb.y2, v.y)};
        nodes.push_back({p, bb, {}});
        vertex_budget -= p.size();
        int id = nodes.size() - 1;
        if (parent >= 0) nodes[parent].kids.push_back(id);
        if (has_inner && inner.x2 - inner.x1 >= 6 && inner.y2 - inner.y1 >= 6) todo.push_back({id, inner});
        return id;
    };
    add(root, false, -1);
    for (size_t t = 0; t < todo.size() && (ll)nodes.size() < max_nodes && vertex_budget >= 3; ++t) {
        auto [par, in] = todo[shape == 1 ? todo.size() - 1 : t];
        if (shape == 1) todo.pop_back(), --t;
        int g = shape == 2 && par == 0 ? 60 : shape == 1 ? 1 : rnd(1, 3);
        ll cw = (in.x2 - in.x1) / g, ch = (in.y2 - in.y1) / g;
        if (cw < 10 || ch < 10) continue;
        for (int i = 0; i < g; ++i)
            for (int j = 0; j < g; ++j) {
                if ((ll)nodes.size() >= max_nodes || vertex_budget < 3) break;
                if (shape == 0 && rnd(0, 2) == 0) continue;
                Box cell{in.x1 + i * cw + 1, in.y1 + j * ch + 1, in.x1 + (i + 1) * cw - 1, in.y1 + (j + 1) * ch - 1};
                // shrink the cell randomly so siblings vary in size
                ll sx = rnd(0, (cell.x2 - cell.x1) / 4), sy = rnd(0, (cell.y2 - cell.y1) / 4);
                if (shape == 1) sx = rnd(0, (cell.x2 - cell.x1) / 1000), sy = rnd(0, (cell.y2 - cell.y1) / 1000);
                cell = {cell.x1 + sx, cell.y1 + sy, cell.x2 - sx, cell.y2 - sy};
                bool leaf = shape != 1 && rnd(0, 3) == 0;
                add(cell, leaf, par);
            }
    }
}

// 1 if q is strictly inside the root and on no border.
bool good_house(P q) {
    int cur = 0;
    while (true) {
        int where = locate(nodes[cur].poly, q);
        if (where != 1) return false;
        int next = -1;
        for (int kid : nodes[cur].kids) {
            const Box &b = nodes[kid].box;
            if (q.x < b.x1 || q.x > b.x2 || q.y < b.y1 || q.y > b.y2) continue;
            int w = locate(nodes[kid].poly, q);
            if (w == 0) return false;
            if (w == 1) next = kid;
        }
        if (next == -1) return true;
        cur = next;
    }
}

void print(const vector<P> &houses) {
    int n = nodes.size();
    vector<int> order(n);
    for (int i = 0; i < n; ++i) order[i] = i;
    for (int i = n - 1; i > 0; --i) swap(order[i], order[rnd(0, i)]);
    string out = to_string(n) + ' ' + to_string(houses.size()) + '\n';
    for (int id : order) {
        vector<P> p = nodes[id].poly;
        reverse(p.begin(), p.end());  // clockwise
        rotate(p.begin(), p.begin() + rnd(0, p.size() - 1), p.end());
        out += to_string(p.size());
        for (P v : p) out += ' ' + to_string(v.x) + ' ' + to_string(v.y);
        out += '\n';
    }
    for (P q : houses) out += to_string(q.x) + ' ' + to_string(q.y) + '\n';
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1:
            cout << "5 3\n4 0 1 1 7 6 8 7 0\n3 2 4 5 6 6 1\n4 3 7 4 6 3 5 2 6\n5 1 3 2 3 3 2 3 1 1 2\n"
                    "4 4 4 5 4 5 3 4 3\n5 7\n2 2\n5 5\n";
            return true;
        case 2: cout << "1 3\n3 0 0 0 10 10 0\n1 1\n2 7\n6 1\n"; return true;
        case 3:
            cout << "2 4\n4 0 0 0 10 10 10 10 0\n4 2 2 2 8 8 8 8 2\n2 1\n2 9\n8 5\n5 5\n";
            return true;
        case 4:
            cout << "3 5\n4 -20 -20 -20 20 20 20 20 -20\n3 -10 -10 -10 10 0 -10\n3 1 -10 1 10 10 -10\n"
                    "-9 0\n2 0\n0 0\n1 -15\n15 15\n";
            return true;
        case 5:
            cout << "2 3\n4 -999999998 -999999998 -999999998 999999998 999999998 999999998 999999998 -999999998\n"
                    "3 -999999990 999999980 0 999999997 999999997 999999981\n"
                    "999999996 999999981\n999999996 999999980\n-999999989 999999981\n";
            return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> houses;
    if (mode == "max") {
        const ll C = 999999998;
        vertex_budget = 33332;
        build({-C, -C, C, C}, seed % 3, 1 << 30);
        while ((int)houses.size() < 22221) {
            P q{rnd(-C, C), rnd(-C, C)};
            if (good_house(q)) houses.push_back(q);
        }
    } else {
        ll side = seed % 2 == 0 ? rnd(12, 40) : rnd(1900000000, 1999999996);
        ll x0 = rnd(-999999998, 999999998 - side), y0 = rnd(-999999998, 999999998 - side);
        if (seed % 2 == 0) x0 = rnd(-20, 0), y0 = rnd(-20, 0);
        vertex_budget = 64;
        build({x0, y0, x0 + side, y0 + side}, 0, rnd(1, 8));
        int q = rnd(1, 8);
        for (int t = 0; t < 100000 && (int)houses.size() < q; ++t) {
            P p{rnd(x0, x0 + side), rnd(y0, y0 + side)};
            if (good_house(p)) houses.push_back(p);
        }
        if (houses.empty()) {  // tiny root: fall back to its vertex average is not safe; use a scan
            for (ll x = x0; x <= x0 + side && houses.empty(); ++x)
                for (ll y = y0; y <= y0 + side && houses.empty(); ++y)
                    if (good_house({x, y})) houses.push_back({x, y});
        }
    }
    print(houses);
    return 0;
}
