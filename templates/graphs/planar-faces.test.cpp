// Stress test: planar-faces.cpp against methods that never use Euler's formula or angles.
// Claims checked: (1) 4000 random drawings on a small lattice (unit sides, at most one diagonal per square, many
// disconnected, over 300 nested), sent through a random integer linear map with determinant > 0: the faces, the area of each
// face and the face on the left of every half-edge equal a flood fill over quarter squares; count_faces gives the same F,
// and exactly one non-positive walk per component with an edge; (2) 1000 random straight-line drawings:
// planar_faces and count_faces agree; (3) E <= 3V - 6 (V >= 3), and 2V - 4 without triangles, on all of them;
// (4) loops and parallel edges in count_faces; (5) coordinates of 10^9; (6) s and t on the outer face: the minimum
// s-t cut (brute force over vertex subsets, random capacities per direction) equals the shortest dual path between the
// two sides of the outer face; (7) a triangulated 300 x 300 grid and 1000 nested or separate squares at full speed.
#define main template_demo_main
#include "planar-faces.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

static mt19937_64 rng(1752);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static int components(int n, const vector<pair<int, int>>& e) {
    vector<vector<int>> adj(n + 1);
    for (auto [u, v] : e) adj[u].push_back(v), adj[v].push_back(u);
    vector<char> seen(n + 1, 0);
    int c = 0;
    for (int s = 1; s <= n; ++s) {
        if (seen[s]) continue;
        ++c;
        vector<int> st = {s};
        seen[s] = 1;
        while (!st.empty()) {
            int v = st.back();
            st.pop_back();
            for (int u : adj[v])
                if (!seen[u]) seen[u] = 1, st.push_back(u);
        }
    }
    return c;
}

static void check_bounds(int n, const vector<pair<int, int>>& e) {
    if (n < 3) return;
    long long m = static_cast<long long>(e.size());
    assert(m <= 3LL * n - 6);
    set<pair<int, int>> s;
    for (auto [u, v] : e) s.insert({min(u, v), max(u, v)});
    vector<vector<int>> adj(n + 1);
    for (auto [u, v] : e) adj[u].push_back(v), adj[v].push_back(u);
    bool triangle = false;
    for (auto [u, v] : e)
        for (int w : adj[u]) triangle |= w != v && s.count({min(w, v), max(w, v)}) > 0;
    if (!triangle) assert(m <= 2LL * n - 4);
}

struct Lattice {  // points (i, j) with 0 <= i <= W, 0 <= j <= H
    int W, H;
    int id(int i, int j) const { return j * (W + 1) + i + 1; }
    int n() const { return (W + 1) * (H + 1); }
    int tri(int i, int j, int k) const {  // quarter k of square (i, j): 0 north, 1 east, 2 south, 3 west; 0 = outside
        if (i < 0 || i >= W || j < 0 || j >= H) return 0;
        return 4 * (j * W + i) + k + 1;
    }
};

static int nested = 0;  // drawings in which a component lies inside a bounded face of another one

static void lattice_test() {
    Lattice g{rnd(1, 7), rnd(1, 7)};
    int dens = rnd(0, 100), dd = rnd(0, 60);
    int x0 = 0, y0 = 0, x1 = g.W, y1 = g.H, rings = rnd(0, 2);  // closed frames cut off from what is inside them
    auto draw = [&](int i, int j, int k, int l, int percent) {  // is the edge (i, j)-(k, l) drawn?
        for (int r = 0; r < rings && x1 - x0 - 2 * r >= 2 && y1 - y0 - 2 * r >= 2; ++r) {
            auto where = [&](int a, int b) {  // 0 outside frame r, 1 on it, 2 inside
                int d = min({a - x0, x1 - a, b - y0, y1 - b}) - r;
                return d < 0 ? 0 : d == 0 ? 1 : 2;
            };
            int p = where(i, j), q = where(k, l);
            if (p == 1 && q == 1 && (i == k || j == l)) return true;
            if (p + q == 3) return false;
        }
        return rnd(1, 100) <= percent;
    };
    vector<pair<int, int>> e;
    vector<pair<int, int>> sides;  // the quarters on the left and on the right of edge i
    int T = 4 * g.W * g.H + 1;
    vector<vector<int>> open(T);
    auto link = [&](int a, int b) { open[a].push_back(b), open[b].push_back(a); };
    auto add = [&](int u, int v, int l, int r) {
        if (rng() % 2) swap(u, v), swap(l, r);
        e.push_back({u, v});
        sides.push_back({l, r});
    };
    for (int j = 0; j <= g.H; ++j)
        for (int i = 0; i < g.W; ++i) {
            int l = g.tri(i, j, 2), r = g.tri(i, j - 1, 0);
            if (draw(i, j, i + 1, j, dens)) add(g.id(i, j), g.id(i + 1, j), l, r);
            else link(l, r);
        }
    for (int j = 0; j < g.H; ++j)
        for (int i = 0; i <= g.W; ++i) {
            int l = g.tri(i - 1, j, 1), r = g.tri(i, j, 3);
            if (draw(i, j, i, j + 1, dens)) add(g.id(i, j), g.id(i, j + 1), l, r);
            else link(l, r);
        }
    for (int j = 0; j < g.H; ++j)
        for (int i = 0; i < g.W; ++i) {
            int N = g.tri(i, j, 0), E = g.tri(i, j, 1), S = g.tri(i, j, 2), O = g.tri(i, j, 3);
            int which = rnd(0, 2);
            if (which == 1 && !draw(i, j, i + 1, j + 1, dd)) which = 0;
            if (which == 2 && !draw(i, j + 1, i + 1, j, dd)) which = 0;
            if (which == 1) add(g.id(i, j), g.id(i + 1, j + 1), N, S);
            else link(N, E), link(S, O);
            if (which == 2) add(g.id(i, j + 1), g.id(i + 1, j), N, S);
            else link(N, O), link(S, E);
        }
    vector<int> order(e.size());
    iota(order.begin(), order.end(), 0);
    shuffle(order.begin(), order.end(), rng);
    vector<pair<int, int>> e2, s2;
    for (int i : order) e2.push_back(e[i]), s2.push_back(sides[i]);
    e = e2, sides = s2;

    long long a, b, c, d, det;
    int lim = rng() % 2 ? 3 : 10000;
    do {
        a = rnd(-lim, lim), b = rnd(-lim, lim), c = rnd(-lim, lim), d = rnd(-lim, lim);
        det = a * d - b * c;
    } while (det <= 0);
    vector<Point> p(g.n() + 1, Point{0, 0});
    long long sx = rnd(-1000, 1000), sy = rnd(-1000, 1000);
    for (int j = 0; j <= g.H; ++j)
        for (int i = 0; i <= g.W; ++i) p[g.id(i, j)] = {a * i + b * j + sx, c * i + d * j + sy};

    vector<int> lab(T, -1);  // flood fill over the quarters; quarter 0 is the outside
    int F = 0;
    for (int s = 0; s < T; ++s) {
        if (lab[s] >= 0) continue;
        vector<int> st = {s};
        lab[s] = F;
        while (!st.empty()) {
            int x = st.back();
            st.pop_back();
            for (int y : open[x])
                if (lab[y] < 0) lab[y] = F, st.push_back(y);
        }
        ++F;
    }
    vector<long long> quarters(F, 0);
    for (int s = 1; s < T; ++s) ++quarters[lab[s]];

    PlanarFaces f = planar_faces(g.n(), p, e);
    int C = components(g.n(), e);
    assert(f.faces == F);
    assert(count_faces(g.n(), e) == make_pair(F, C));
    vector<int> to(F, -1);
    to[0] = 0;
    for (size_t i = 0; i < e.size(); ++i)
        for (int side = 0; side < 2; ++side) {
            int mine = f.left[2 * i + side], theirs = lab[side ? sides[i].second : sides[i].first];
            if (to[mine] < 0) to[mine] = theirs;
            assert(to[mine] == theirs);
        }
    assert(set<int>(to.begin(), to.end()).size() == static_cast<size_t>(F));
    for (int k = 1; k < F; ++k) assert(2 * f.area2[k] == quarters[to[k]] * det);
    int isolated = 0, outer = 0;
    vector<int> deg(g.n() + 1, 0);
    for (auto [u, v] : e) ++deg[u], ++deg[v];
    for (int v = 1; v <= g.n(); ++v) isolated += deg[v] == 0;
    for (const auto& w : f.walks) {
        long long s = 0;
        for (size_t i = 0; i < w.size(); ++i) s += cross({sx, sy}, p[w[i]], p[w[(i + 1) % w.size()]]);
        outer += s <= 0;
    }
    assert(outer == C - isolated);
    for (size_t k = 0; k < f.walks.size(); ++k) {
        long long s = 0;
        for (size_t i = 0; i < f.walks[k].size(); ++i) s += cross({sx, sy}, p[f.walks[k][i]], p[f.walks[k][(i + 1) % f.walks[k].size()]]);
        if (s <= 0 && f.walk_face[k] != 0) {
            ++nested;
            break;
        }
    }
    check_bounds(g.n(), e);
}

static int sgn(long long x) { return (x > 0) - (x < 0); }
static bool on(Point a, Point b, Point q) {
    return cross(a, b, q) == 0 && min(a.x, b.x) <= q.x && q.x <= max(a.x, b.x) && min(a.y, b.y) <= q.y && q.y <= max(a.y, b.y);
}

static void straight_line_test() {
    int n = rnd(1, 14), R = rnd(4, 30);
    set<pair<int, int>> used;
    vector<Point> p(1, Point{0, 0});
    while (static_cast<int>(p.size()) <= n) {
        int x = rnd(0, R), y = rnd(0, R);
        if (used.insert({x, y}).second) p.push_back({x, y});
    }
    vector<pair<int, int>> e;
    int tries = rnd(0, 4 * n);
    if (rng() % 3 == 0) tries = 60 * n;
    while (tries-- > 0 && n >= 2) {
        int u = rnd(1, n), v = rnd(1, n);
        if (u == v) continue;
        bool ok = true;
        for (int w = 1; w <= n; ++w) ok &= w == u || w == v || !on(p[u], p[v], p[w]);
        for (auto [a, b] : e) {
            if (min(a, b) == min(u, v) && max(a, b) == max(u, v)) ok = false;
            if (a == u || a == v || b == u || b == v) continue;
            ok &= !(sgn(cross(p[u], p[v], p[a])) * sgn(cross(p[u], p[v], p[b])) < 0 &&
                    sgn(cross(p[a], p[b], p[u])) * sgn(cross(p[a], p[b], p[v])) < 0);
        }
        if (ok) e.push_back({u, v});
    }
    PlanarFaces f = planar_faces(n, p, e);
    int C = components(n, e), E = static_cast<int>(e.size());
    assert(f.faces == E - n + C + 1);
    assert(count_faces(n, e) == make_pair(f.faces, C));
    check_bounds(n, e);
    for (int k = 1; k < f.faces; ++k) assert(f.area2[k] > 0);
}

static void multigraph_test() {  // loops and parallel edges: only the count makes sense
    int n = rnd(1, 6), m = rnd(0, 10);
    vector<pair<int, int>> e;
    for (int i = 0; i < m; ++i) e.push_back({rnd(1, n), rnd(1, n)});
    int C = components(n, e);
    assert(count_faces(n, e) == make_pair(m - n + C + 1, C));
}

static void min_cut_test() {
    Lattice g{rnd(1, 3), rnd(1, 2)};
    vector<pair<int, int>> e;
    auto add = [&](int u, int v) { e.push_back(rng() % 2 ? make_pair(u, v) : make_pair(v, u)); };
    int dens = rnd(40, 100);
    for (int j = 0; j <= g.H; ++j)
        for (int i = 0; i <= g.W; ++i) {
            if (i < g.W && rnd(1, 100) <= dens) add(g.id(i, j), g.id(i + 1, j));
            if (j < g.H && rnd(1, 100) <= dens) add(g.id(i, j), g.id(i, j + 1));
            if (i < g.W && j < g.H && rng() % 2) {
                if (rng() % 2) add(g.id(i, j), g.id(i + 1, j + 1));
                else add(g.id(i + 1, j), g.id(i, j + 1));
            }
        }
    int m = static_cast<int>(e.size()), n = g.n(), s = g.id(0, 0), t = g.id(g.W, g.H);
    vector<int> cap(2 * m);  // cap[h]: capacity in the direction of half-edge h (0 = one-way)
    bool undirected = rng() % 2;
    for (int i = 0; i < m; ++i) cap[2 * i] = rnd(0, 9), cap[2 * i + 1] = undirected ? cap[2 * i] : rnd(0, 9) * rnd(0, 1);
    long long best = 1e18;
    for (int mask = 0; mask < (1 << n); ++mask) {
        if (!(mask >> (s - 1) & 1) || (mask >> (t - 1) & 1)) continue;
        long long c = 0;
        for (int h = 0; h < 2 * m; ++h) {
            int u = h % 2 ? e[h / 2].second : e[h / 2].first, v = h % 2 ? e[h / 2].first : e[h / 2].second;
            if ((mask >> (u - 1) & 1) && !(mask >> (v - 1) & 1)) c += cap[h];
        }
        best = min(best, c);
    }
    // a detour s -> ... -> t drawn over the top of the lattice splits the outer face into its right (A) and left (B) side
    vector<Point> p(n + 1, Point{0, 0});
    for (int j = 0; j <= g.H; ++j)
        for (int i = 0; i <= g.W; ++i) p[g.id(i, j)] = {i, j};
    p.push_back({-1, 0}), p.push_back({-1, g.H + 1}), p.push_back({g.W, g.H + 1});
    vector<pair<int, int>> all = e;
    all.push_back({s, n + 1}), all.push_back({n + 1, n + 2}), all.push_back({n + 2, n + 3}), all.push_back({n + 3, t});
    PlanarFaces f = planar_faces(n + 3, p, all);
    int A = f.left[2 * m + 1], B = f.left[2 * m];
    vector<long long> dist(f.faces, 1e18);
    dist[A] = 0;
    for (int round = 0; round < f.faces; ++round)
        for (int h = 0; h < 2 * m; ++h) dist[f.left[h ^ 1]] = min(dist[f.left[h ^ 1]], dist[f.left[h]] + cap[h]);
    assert(dist[B] == best);
}

int main() {
    for (int it = 0; it < 4000; ++it) lattice_test();
    assert(nested > 300);
    for (int it = 0; it < 1000; ++it) straight_line_test();
    for (int it = 0; it < 1000; ++it) multigraph_test();
    for (int it = 0; it < 600; ++it) min_cut_test();
    {  // the largest coordinates: a square of side 2 * 10^9 with one diagonal and a small square inside
        const long long B = 1000000000;
        vector<Point> p = {{0, 0}, {-B, -B}, {B, -B}, {B, B}, {-B, B}, {5, 1}, {7, 1}, {7, 3}, {5, 3}};
        vector<pair<int, int>> e = {{1, 2}, {2, 3}, {3, 4}, {4, 1}, {1, 3}, {5, 6}, {6, 7}, {7, 8}, {8, 5}};
        PlanarFaces f = planar_faces(8, p, e);
        assert(f.faces == 4);
        vector<long long> a(f.area2.begin() + 1, f.area2.end());
        sort(a.begin(), a.end());
        assert(a == (vector<long long>{8, 4 * B * B - 8, 4 * B * B}));
        e.erase(e.begin() + 4);  // without the diagonal: twice the area is 8 * 10^18
        assert(planar_faces(8, p, e).area2[1] + planar_faces(8, p, e).area2[2] == 8 * B * B);
    }
    {  // triangulated 300 x 300 grid
        Lattice g{299, 299};
        vector<Point> p(g.n() + 1, Point{0, 0});
        vector<pair<int, int>> e;
        for (int j = 0; j <= g.H; ++j)
            for (int i = 0; i <= g.W; ++i) {
                p[g.id(i, j)] = {i, j};
                if (i < g.W) e.push_back({g.id(i, j), g.id(i + 1, j)});
                if (j < g.H) e.push_back({g.id(i, j), g.id(i, j + 1)});
                if (i < g.W && j < g.H) e.push_back({g.id(i, j), g.id(i + 1, j + 1)});
            }
        PlanarFaces f = planar_faces(g.n(), p, e);
        assert(f.faces == 2 * 299 * 299 + 1);
        for (int k = 1; k < f.faces; ++k) assert(f.area2[k] == 1);
    }
    {  // 500 nested squares, then 500 separate ones inside the innermost
        vector<Point> p(1, Point{0, 0});
        vector<pair<int, int>> e;
        auto square = [&](long long x, long long y, long long s) {
            int b = static_cast<int>(p.size());
            p.push_back({x, y}), p.push_back({x + s, y}), p.push_back({x + s, y + s}), p.push_back({x, y + s});
            for (int k = 0; k < 4; ++k) e.push_back({b + k, b + (k + 1) % 4});
        };
        for (int k = 0; k < 500; ++k) square(k, k, 5000 - 2 * k);
        for (int k = 0; k < 500; ++k) square(600 + 2 * k, 700, 1);
        PlanarFaces f = planar_faces(static_cast<int>(p.size()) - 1, p, e);
        assert(f.faces == 1001);
        multiset<long long> got(f.area2.begin() + 1, f.area2.end()), want;
        for (long long k = 0; k < 499; ++k) want.insert(2 * ((5000 - 2 * k) * (5000 - 2 * k) - (4998 - 2 * k) * (4998 - 2 * k)));
        want.insert(2 * (4002LL * 4002 - 500));
        for (int k = 0; k < 500; ++k) want.insert(2);
        assert(got == want);
    }
    cout << "planar-faces: OK\n";
    return 0;
}
