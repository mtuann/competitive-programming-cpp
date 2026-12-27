// Template: regions of a planar drawing: Euler's formula with a DSU, and every face from vertex coordinates
// Signal: "how many regions does the drawing cut the plane into", "roads meet only at junctions", "the area of
//         every region", "which two regions does this edge separate" (the dual graph).
// Assumes: vertices 1..n (index 0 of `p` unused), edges (u, v) in input order. count_faces: any planar drawing,
//          curves, loops and parallel edges allowed. planar_faces: straight segments between distinct integer points
//          with |x|, |y| <= 10^9, no loop, no repeated edge, two segments meet only at a common endpoint, and no
//          vertex inside a segment. The drawing may be disconnected and nested.
// Exposes: count_faces(n, edges) = {F, C}: faces (the outer one included) and connected components;
//          planar_faces(n, p, edges): .faces = F, face 0 is the outer face, 1..F-1 are bounded;
//          .left[h] = the face on the left of half-edge h, where h = 2i runs u -> v along edge i and h = 2i + 1
//          runs v -> u (so edge i separates left[2i] and left[2i + 1]: the dual graph);
//          .area2[f] = twice the area of bounded face f, holes subtracted (area2[0] = 0);
//          .walks[k] = one boundary walk (vertices, the face on its left), .walk_face[k] = that face.
// Complexity: count_faces O((n + m) log n); planar_faces O(n + m log m + K m) for K components that have an edge.
//             Memory O(n + m).
// Main trap: crossing segments: put a vertex at every crossing first; a disconnected drawing has one non-positive
//            walk per component with an edge, not one in all.
// Demo input: n m, then n lines x y, then m lines u v. Demo output: F, then twice the area of each bounded face.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/planar-graphs/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/planar-graphs/rainbow/

#include <algorithm>
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

pair<int, int> count_faces(int n, const vector<pair<int, int>>& edges) {
    vector<int> parent(n + 1);
    iota(parent.begin(), parent.end(), 0);
    auto find = [&](int v) {
        while (parent[v] != v) v = parent[v] = parent[parent[v]];
        return v;
    };
    int faces = 1, comps = n;
    for (auto [u, v] : edges) {
        int a = find(u), b = find(v);
        if (a != b) parent[a] = b, --comps;  // joins two pieces: no new region
        else ++faces;                        // closes a cycle: one region becomes two
    }
    return {faces, comps};  // faces = E - V + C + 1
}

struct Point {
    long long x, y;
};
static long long cross(Point o, Point a, Point b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }

struct PlanarFaces {
    int faces = 1;
    vector<int> left, walk_face;
    vector<long long> area2;
    vector<vector<int>> walks;
};

PlanarFaces planar_faces(int n, const vector<Point>& p, const vector<pair<int, int>>& edges) {
    int H = 2 * static_cast<int>(edges.size());
    vector<int> from(H), nxt(H), walk_of(H, -1);
    vector<vector<int>> out(n + 1);
    for (int h = 0; h < H; ++h) {
        from[h] = h % 2 ? edges[h / 2].second : edges[h / 2].first;
        out[from[h]].push_back(h);
    }
    for (int v = 1; v <= n; ++v) {
        auto lower = [&](Point q) { return q.y < p[v].y || (q.y == p[v].y && q.x < p[v].x); };  // angle in [pi, 2 pi)
        sort(out[v].begin(), out[v].end(), [&](int g, int h) {
            Point a = p[from[g ^ 1]], b = p[from[h ^ 1]];
            if (lower(a) != lower(b)) return lower(b);
            return cross(p[v], a, b) > 0;
        });
        int deg = static_cast<int>(out[v].size());
        for (int k = 0; k < deg; ++k) nxt[out[v][k] ^ 1] = out[v][(k + deg - 1) % deg];  // turn to the next one clockwise
    }
    PlanarFaces res;
    res.area2 = {0};
    vector<long long> area;  // twice the signed area of each walk
    for (int s = 0; s < H; ++s) {
        if (walk_of[s] >= 0) continue;
        __int128 sum = 0;
        vector<int> walk;
        for (int h = s; walk_of[h] < 0; h = nxt[h]) {
            walk_of[h] = static_cast<int>(res.walks.size());
            walk.push_back(from[h]);
            sum += cross({0, 0}, p[from[h]], p[from[h ^ 1]]);
        }
        area.push_back(static_cast<long long>(sum));
        res.walks.push_back(walk);
        res.walk_face.push_back(sum > 0 ? res.faces++ : 0);  // positive: the walk around a bounded face
        if (sum > 0) res.area2.push_back(area.back());
    }
    int W = static_cast<int>(res.walks.size());
    for (int k = 0; k < W; ++k) {
        if (area[k] > 0) continue;  // the walk around the outside of a component: which face is it in?
        Point q = p[res.walks[k][0]];
        for (int v : res.walks[k])
            if (p[v].x < q.x || (p[v].x == q.x && p[v].y < q.y)) q = p[v];
        vector<char> odd(W, 0);
        for (int h = 0; h < H; ++h) {  // edges that cross the ray going down from q
            Point a = p[from[h]], b = p[from[h ^ 1]];
            if (a.x > b.x) swap(a, b);
            if (a.x <= q.x && q.x < b.x && cross(a, b, q) > 0) odd[walk_of[h]] ^= 1;
        }
        int best = -1;
        for (int j = 0; j < W; ++j)
            if (odd[j] && area[j] > 0 && (best < 0 || area[j] < area[best])) best = j;
        if (best < 0) continue;  // in no bounded face: the outer face, 0
        res.walk_face[k] = res.walk_face[best];
        res.area2[res.walk_face[k]] += area[k];  // area[k] <= 0: cut the hole out
    }
    res.left.resize(H);
    for (int h = 0; h < H; ++h) res.left[h] = res.walk_face[walk_of[h]];
    return res;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<Point> p(n + 1, Point{0, 0});
    for (int v = 1; v <= n; ++v) cin >> p[v].x >> p[v].y;
    vector<pair<int, int>> edges(m);
    for (auto& [u, v] : edges) cin >> u >> v;
    PlanarFaces f = planar_faces(n, p, edges);
    cout << f.faces << '\n';
    for (int k = 1; k < f.faces; ++k) cout << f.area2[k] << '\n';
    return 0;
}
