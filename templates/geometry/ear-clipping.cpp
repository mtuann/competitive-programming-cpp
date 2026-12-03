// Template: triangulation of a simple polygon by ear clipping
// Signal: "split this simple polygon into triangles", "sum something over a triangulation", "fan out a non-convex polygon".
// Assumes: the vertices of ONE simple polygon in a 0-based vector<Pt>, in either orientation; integer coordinates with
//          |x|, |y| <= 1e9 (orientation in __int128); no repeated vertex; collinear (180-degree) vertices allowed.
// Exposes: Pt, orient(a, b, c), ear_clipping(poly) -> n - 2 triangles {i, j, k} (vertex indices, counter-clockwise, each
//          of positive area). Returns fewer than n - 2 triangles only when the input is not a simple polygon.
// Complexity: O(n^2) time (each clip rechecks its two neighbors in O(n), and the search for the next ear walks the ring),
//             O(n) memory.
// Main trap: an ear test that ignores vertices ON the triangle's boundary (a collinear vertex on the diagonal makes the
//            "ear" invalid), or that accepts a 180-degree vertex (a triangle of area 0).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/triangulation-voronoi/

#include <array>
#include <iostream>
#include <vector>

using namespace std;

using ll = long long;

struct Pt {
    ll x, y;
};

// cross(b - a, c - a) as a sign: +1 counter-clockwise, -1 clockwise, 0 collinear. Exact for |coordinates| <= 1e9.
int orient(const Pt &a, const Pt &b, const Pt &c) {
    __int128 v = (__int128)(b.x - a.x) * (c.y - a.y) - (__int128)(b.y - a.y) * (c.x - a.x);
    return v > 0 ? 1 : v < 0 ? -1 : 0;
}

vector<array<int, 3>> ear_clipping(const vector<Pt> &poly) {
    int n = (int)poly.size();
    vector<array<int, 3>> tris;
    if (n < 3) return tris;
    // s = +1 for a counter-clockwise polygon, -1 for a clockwise one: "convex" means orient(...) == s.
    __int128 area2 = 0;
    for (int i = 0; i < n; ++i) {
        const Pt &a = poly[i], &b = poly[(i + 1) % n];
        area2 += (__int128)a.x * b.y - (__int128)a.y * b.x;
    }
    if (area2 == 0) return tris;
    int s = area2 > 0 ? 1 : -1;

    vector<int> prv(n), nxt(n);
    for (int i = 0; i < n; ++i) prv[i] = (i + n - 1) % n, nxt[i] = (i + 1) % n;

    // v is an ear: strictly convex, and no other remaining vertex lies in the CLOSED triangle (prv, v, nxt).
    auto is_ear = [&](int v) {
        int u = prv[v], w = nxt[v];
        const Pt &a = poly[u], &b = poly[v], &c = poly[w];
        if (orient(a, b, c) != s) return false;
        for (int x = nxt[w]; x != u; x = nxt[x]) {
            const Pt &q = poly[x];
            if (orient(a, b, q) * s >= 0 && orient(b, c, q) * s >= 0 && orient(c, a, q) * s >= 0) return false;
        }
        return true;
    };
    vector<char> ear(n);
    for (int i = 0; i < n; ++i) ear[i] = is_ear(i);

    int left = n, v = 0, misses = 0;
    while (left > 3) {
        if (!ear[v]) {
            v = nxt[v];
            if (++misses > left) return tris;   // a full lap without an ear: the input is not simple
            continue;
        }
        misses = 0;
        int u = prv[v], w = nxt[v];
        if (s > 0) tris.push_back({u, v, w});
        else tris.push_back({w, v, u});
        nxt[u] = w, prv[w] = u;
        --left;
        ear[u] = is_ear(u);   // only the two neighbors change their triangle
        ear[w] = is_ear(w);
        v = w;
    }
    int u = prv[v], w = nxt[v];
    if (s > 0) tris.push_back({u, v, w});
    else tris.push_back({w, v, u});
    return tris;
}

int main() {
    // An arrowhead (non-convex, counter-clockwise) with one 180-degree vertex at (2, 0).
    vector<Pt> poly = {{0, 0}, {2, 0}, {4, 0}, {2, 2}, {4, 4}, {0, 4}};
    vector<array<int, 3>> t = ear_clipping(poly);
    cout << t.size() << '\n';   // n - 2 = 4
    for (auto &x : t) cout << x[0] << ' ' << x[1] << ' ' << x[2] << '\n';
    return 0;
}
