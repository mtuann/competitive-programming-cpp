// Template: static k-d tree in the plane (median splits, bounding boxes, box sum, nearest, farthest, k nearest)
// Signal: "for each query point, the nearest (farthest) of n given points"; sums over a rectangle on a fixed point
//         set with huge coordinates, online; "is the region box inside / outside / undecided?" is easy to answer.
// Assumes: 0-based vector<Point>; tree nodes are half-open index ranges [l, r) whose node is the middle index;
//          query rectangles are inclusive [X0, X1] x [Y0, Y1]. Duplicates allowed. Coordinates: |x|, |y| <= 10^9
//          for Euclid2 (a squared distance is at most 8 * 10^18), <= 2 * 10^18 for Manhattan; sums fit in long long.
// Exposes: Point {x, y, w, id}; KDTree<Metric>(points, wider_side = false); sum(X0, X1, Y0, Y1); nearest(x, y, skip) and
//          farthest(x, y, skip) -> {distance, id} (the point with id == skip is ignored; {-1, -1} if none is left);
//          k_nearest(x, y, k) -> the k smallest {distance, id}, sorted. Euclid2 distances are squared.
// Complexity: build O(n log n); sum O(sqrt n) worst case; nearest / farthest: fast on typical data, O(n) worst case;
//             O(n) memory (72 bytes per point).
// Main trap: nearest() has no good worst-case bound (points on a circle, query at the center: every box is opened), and
//            the split rule matters: alternating axes give sum() its bound, wider_side = true is better for nearest()
//            on stretched data but loses that bound.
// Demo input: n, then n lines "x y w"; q, then q lines "x y". Demo output: per query, the Manhattan distance to the
//             nearest point and the sum of w over the square [x - 1, x + 1] x [y - 1, y + 1].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/k-d-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/k-d-tree/hideandseek/

#include <algorithm>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y, w;
    int id;
};

// A metric maps |dx|, |dy| to a distance and must not decrease when |dx| or |dy| grows.
struct Manhattan { static ll of(ll dx, ll dy) { return dx + dy; } };
struct Euclid2 { static ll of(ll dx, ll dy) { return dx * dx + dy * dy; } };

template <class Metric>
struct KDTree {
    struct Node {
        ll x0, x1, y0, y1, sum;                       // bounding box and total weight of the subtree
    };
    vector<Point> p;                                  // p[m] is the point stored at node m = (l + r) / 2
    vector<Node> t;

    bool wider;                                       // false: alternate x, y (rectangles); true: split the wider side

    explicit KDTree(vector<Point> pts, bool wider_side = false) : p(std::move(pts)), t(p.size()), wider(wider_side) {
        build(0, p.size(), 0);
    }

    void build(int l, int r, int axis) {
        if (l >= r) return;
        int m = (l + r) / 2;
        Node b = {p[l].x, p[l].x, p[l].y, p[l].y, 0};
        for (int i = l; i < r; ++i) {
            b.x0 = min(b.x0, p[i].x), b.x1 = max(b.x1, p[i].x);
            b.y0 = min(b.y0, p[i].y), b.y1 = max(b.y1, p[i].y);
            b.sum += p[i].w;
        }
        t[m] = b;
        if (wider) axis = b.y1 - b.y0 > b.x1 - b.x0;
        nth_element(p.begin() + l, p.begin() + m, p.begin() + r,
                    [&](const Point& a, const Point& c) { return axis ? a.y < c.y : a.x < c.x; });
        build(l, m, !axis);
        build(m + 1, r, !axis);
    }

    ll sum(ll X0, ll X1, ll Y0, ll Y1) const { return sum(0, p.size(), X0, X1, Y0, Y1); }
    ll sum(int l, int r, ll X0, ll X1, ll Y0, ll Y1) const {
        if (l >= r) return 0;
        int m = (l + r) / 2;
        const Node& b = t[m];
        if (b.x1 < X0 || X1 < b.x0 || b.y1 < Y0 || Y1 < b.y0) return 0;                  // outside
        if (X0 <= b.x0 && b.x1 <= X1 && Y0 <= b.y0 && b.y1 <= Y1) return b.sum;          // inside
        bool in = X0 <= p[m].x && p[m].x <= X1 && Y0 <= p[m].y && p[m].y <= Y1;
        return (in ? p[m].w : 0) + sum(l, m, X0, X1, Y0, Y1) + sum(m + 1, r, X0, X1, Y0, Y1);
    }

    // Smallest and largest possible distance from (x, y) to a point of the box.
    static ll box_near(const Node& b, ll x, ll y) {
        return Metric::of(max({b.x0 - x, x - b.x1, 0LL}), max({b.y0 - y, y - b.y1, 0LL}));
    }
    static ll box_far(const Node& b, ll x, ll y) { return Metric::of(max(x - b.x0, b.x1 - x), max(y - b.y0, b.y1 - y)); }
    static ll dist(const Point& a, ll x, ll y) { return Metric::of(a.x < x ? x - a.x : a.x - x, a.y < y ? y - a.y : a.y - y); }

    pair<ll, int> nearest(ll x, ll y, int skip = -1) const {
        pair<ll, int> best(-1, -1);
        if (!p.empty()) nearest(0, p.size(), x, y, skip, best);
        return best;
    }
    void nearest(int l, int r, ll x, ll y, int skip, pair<ll, int>& best) const {        // l < r
        int m = (l + r) / 2;
        ll d = dist(p[m], x, y);
        if (p[m].id != skip && (best.second < 0 || d < best.first)) best = {d, p[m].id};
        int cl[2] = {l, m + 1}, cr[2] = {m, r};
        ll bound[2] = {-1, -1};                                                          // -1: empty child
        for (int c : {0, 1}) if (cl[c] < cr[c]) bound[c] = box_near(t[(cl[c] + cr[c]) / 2], x, y);
        int first = bound[1] < bound[0];                                                 // closer box first
        for (int c : {first, 1 - first})
            if (bound[c] >= 0 && (best.second < 0 || bound[c] < best.first)) nearest(cl[c], cr[c], x, y, skip, best);
    }

    pair<ll, int> farthest(ll x, ll y, int skip = -1) const {
        pair<ll, int> best(-1, -1);
        if (!p.empty()) farthest(0, p.size(), x, y, skip, best);
        return best;
    }
    void farthest(int l, int r, ll x, ll y, int skip, pair<ll, int>& best) const {       // l < r
        int m = (l + r) / 2;
        ll d = dist(p[m], x, y);
        if (p[m].id != skip && d > best.first) best = {d, p[m].id};
        int cl[2] = {l, m + 1}, cr[2] = {m, r};
        ll bound[2] = {-1, -1};
        for (int c : {0, 1}) if (cl[c] < cr[c]) bound[c] = box_far(t[(cl[c] + cr[c]) / 2], x, y);
        int first = bound[1] > bound[0];                                                 // farther box first
        for (int c : {first, 1 - first})
            if (bound[c] > best.first) farthest(cl[c], cr[c], x, y, skip, best);
    }

    vector<pair<ll, int>> k_nearest(ll x, ll y, int k) const {
        priority_queue<pair<ll, int>> heap;           // the k best so far, the worst of them on top
        if (k > 0) k_nearest(0, p.size(), x, y, k, heap);
        vector<pair<ll, int>> res;
        for (; !heap.empty(); heap.pop()) res.push_back(heap.top());
        reverse(res.begin(), res.end());
        return res;
    }
    void k_nearest(int l, int r, ll x, ll y, int k, priority_queue<pair<ll, int>>& heap) const {
        if (l >= r) return;
        int m = (l + r) / 2;
        if ((int)heap.size() == k && box_near(t[m], x, y) > heap.top().first) return;    // '>': ties go by id
        heap.push({dist(p[m], x, y), p[m].id});
        if ((int)heap.size() > k) heap.pop();
        bool right = m + 1 < r && (l == m || box_near(t[(m + 1 + r) / 2], x, y) < box_near(t[(l + m) / 2], x, y));
        if (right) k_nearest(m + 1, r, x, y, k, heap), k_nearest(l, m, x, y, k, heap);
        else k_nearest(l, m, x, y, k, heap), k_nearest(m + 1, r, x, y, k, heap);
    }
};

int main() {
    int n, q;
    if (!(cin >> n)) return 0;
    vector<Point> pts(n);
    for (int i = 0; i < n; ++i) cin >> pts[i].x >> pts[i].y >> pts[i].w, pts[i].id = i;
    KDTree<Manhattan> tree(pts);                      // pass true as well when there are only nearest() queries
    cin >> q;
    while (q--) {
        ll x, y;
        cin >> x >> y;
        cout << tree.nearest(x, y).first << ' ' << tree.sum(x - 1, x + 1, y - 1, y + 1) << '\n';
    }
    return 0;
}
