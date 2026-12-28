// Problem: Manhattan MST
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/manhattanmst
// Topic: geometry, Manhattan distance (octant nearest neighbors + Kruskal)
// Idea: an MST of the complete Manhattan graph only uses, for each point, an edge to its nearest point in each of
// the 8 half-open octants; 4 sweeps (the other 4 octants are the same edges seen from the other end) find them
// with a Fenwick tree of min (x + y), then Kruskal runs on <= 4N edges. Duplicate points get weight-0 edges first.
// Limits: 1 <= N <= 2e5, 0 <= x, y <= 1e9 (duplicates allowed); O(N log N). Any MST is accepted.

#include <algorithm>
#include <array>
#include <climits>
#include <cstdio>
#include <numeric>
#include <string>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y;
};

// For every point s: the nearest point p (Manhattan) in the half-open octant
//   A (strictB = false): y_p >= y_s and x_p - y_p >  x_s - y_s   (directions in [0, 45) degrees)
//   B (strictB = true):  y_p >  y_s and x_p - y_p >= x_s - y_s   (directions in (0, 45] degrees)
// In such an octant the distance is (x_p + y_p) - (x_s + y_s), so "nearest" = smallest x_p + y_p: a dominance query.
void octant_sweep(const vector<Point>& p, bool strictB, vector<array<ll, 3>>& edges) {
    int n = p.size();
    vector<ll> ys(n);
    for (int i = 0; i < n; ++i) ys[i] = p[i].y;
    sort(ys.begin(), ys.end());
    ys.erase(unique(ys.begin(), ys.end()), ys.end());
    int m = ys.size();
    // Fenwick tree over reversed y ranks: prefix min over ranks >= r gives min (x + y, index) among y >= ys[r].
    vector<pair<ll, int>> fw(m + 1, {LLONG_MAX, -1});
    auto upd = [&](int r, pair<ll, int> v) { for (int i = m - r; i <= m; i += i & -i) fw[i] = min(fw[i], v); };
    auto qry = [&](int r) { pair<ll, int> v = {LLONG_MAX, -1}; for (int i = m - r; i > 0; i -= i & -i) v = min(v, fw[i]); return v; };
    auto rk = [&](ll y) { return int(lower_bound(ys.begin(), ys.end(), y) - ys.begin()); };
    vector<int> ord(n);
    iota(ord.begin(), ord.end(), 0);
    sort(ord.begin(), ord.end(), [&](int a, int b) { return p[a].x - p[a].y > p[b].x - p[b].y; });  // x - y descending
    for (int g = 0; g < n;) {
        int h = g;
        while (h < n && p[ord[h]].x - p[ord[h]].y == p[ord[g]].x - p[ord[g]].y) ++h;  // group with equal x - y
        auto ask = [&]() {
            for (int t = g; t < h; ++t) {
                int s = ord[t];
                int r = rk(p[s].y) + (strictB ? 1 : 0);              // y_p >= y_s (A) or y_p > y_s (B)
                if (r >= m) continue;
                auto [val, j] = qry(r);
                if (j >= 0) edges.push_back({val - (p[s].x + p[s].y), s, j});
            }
        };
        auto put = [&]() { for (int t = g; t < h; ++t) upd(rk(p[ord[t]].y), {p[ord[t]].x + p[ord[t]].y, ord[t]}); };
        if (strictB) put(), ask();   // B: equal x - y allowed, so the group is visible to itself (y strictly above)
        else ask(), put();           // A: x - y strictly greater, so the group is inserted after its queries
        g = h;
    }
}

vector<array<ll, 3>> octant_candidates(const vector<Point>& pts) {
    vector<array<ll, 3>> edges;
    // directions [0,45) as A; [45,90) via (y, x) as B; [90,135) via (y, -x) as A; [135,180) via (-x, y) as B
    const int sx[4][2] = {{0, 1}, {1, 0}, {1, 0}, {0, 1}};   // which coordinate becomes x', y'
    const int sg[4][2] = {{1, 1}, {1, 1}, {1, -1}, {-1, 1}};
    for (int k = 0; k < 4; ++k) {
        vector<Point> q(pts.size());
        for (size_t i = 0; i < pts.size(); ++i) {
            ll c[2] = {pts[i].x, pts[i].y};
            q[i] = {sg[k][0] * c[sx[k][0]], sg[k][1] * c[sx[k][1]]};
        }
        octant_sweep(q, k % 2 == 1, edges);
    }
    return edges;
}

struct DSU {
    vector<int> par;
    explicit DSU(int n) : par(n) { iota(par.begin(), par.end(), 0); }
    int find(int v) { return par[v] == v ? v : par[v] = find(par[v]); }
    bool unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return false;
        par[a] = b;
        return true;
    }
};

pair<ll, vector<pair<int, int>>> manhattan_mst(const vector<Point>& pts) {
    int n = pts.size();
    // duplicates lie in no octant of each other: join equal points first with weight 0, keep one representative
    vector<int> ord(n);
    iota(ord.begin(), ord.end(), 0);
    sort(ord.begin(), ord.end(), [&](int a, int b) { return make_pair(pts[a].x, pts[a].y) < make_pair(pts[b].x, pts[b].y); });
    vector<array<ll, 3>> edges;
    vector<int> rep;                     // representative input index of each distinct point
    vector<Point> uniq;
    for (int t = 0; t < n; ++t) {
        int i = ord[t];
        if (t > 0 && pts[i].x == pts[ord[t - 1]].x && pts[i].y == pts[ord[t - 1]].y) edges.push_back({0, i, ord[t - 1]});
        else rep.push_back(i), uniq.push_back(pts[i]);
    }
    for (auto [w, a, b] : octant_candidates(uniq)) edges.push_back({w, rep[a], rep[b]});
    sort(edges.begin(), edges.end());
    DSU dsu(n);
    ll total = 0;
    vector<pair<int, int>> tree;
    for (auto [w, a, b] : edges)
        if (dsu.unite(a, b)) total += w, tree.push_back({(int)a, (int)b});
    return {total, tree};
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Point> pts(n);
    for (auto& p : pts) scanf("%lld %lld", &p.x, &p.y);
    auto [total, tree] = manhattan_mst(pts);
    string out = to_string(total) + '\n';
    for (auto [a, b] : tree) out += to_string(a) + ' ' + to_string(b) + '\n';
    fputs(out.c_str(), stdout);
    return 0;
}
