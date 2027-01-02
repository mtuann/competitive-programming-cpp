// Template: k-d tree with lazy tags: add a value to every point of a rectangle, sum over a rectangle
// Signal: a fixed point set with large coordinates; "add v to all points in the rectangle" mixed with rectangle sums,
//         online (pairs such as (Euler-tour time, depth) turn tree updates into rectangles).
// Assumes: 0-based points fixed at construction; half-open tree ranges [l, r) with the middle index as root;
//          inclusive rectangles [X0, X1] x [Y0, Y1]; n * (total added) + initial weights fit in long long.
// Exposes: KDTreeLazy(points); add(X0, X1, Y0, Y1, v); sum(X0, X1, Y0, Y1).
// Complexity: O(n log n) build, O(sqrt n) per operation in the worst case, O(n) memory (72 bytes per point).
// Main trap: a node stores a point of its own: push_down must add the tag to the two children, and apply() must change
//            the own point, the subtree sum (v * size) and the tag together.
// Demo input: n, then "x y w" lines; q, then "1 x0 x1 y0 y1 v" (add) or "2 x0 x1 y0 y1" (sum). Demo output: the sums.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/k-d-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/k-d-tree/simpleproblem/

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y, w;
};

struct KDTreeLazy {
    struct Node {
        ll x0, x1, y0, y1, sum, tag;                  // tag: still to be added to every point of both children
    };
    vector<Point> p;
    vector<Node> t;

    explicit KDTreeLazy(vector<Point> pts) : p(std::move(pts)), t(p.size()) { build(0, p.size(), 0); }

    void build(int l, int r, int axis) {
        if (l >= r) return;
        int m = (l + r) / 2;
        nth_element(p.begin() + l, p.begin() + m, p.begin() + r,
                    [&](const Point& a, const Point& b) { return axis ? a.y < b.y : a.x < b.x; });
        build(l, m, !axis);
        build(m + 1, r, !axis);
        t[m] = {p[m].x, p[m].x, p[m].y, p[m].y, 0, 0};
        if (l < m) grow(t[m], t[(l + m) / 2]);
        if (m + 1 < r) grow(t[m], t[(m + 1 + r) / 2]);
        pull(l, r);
    }
    static void grow(Node& a, const Node& b) {
        a.x0 = min(a.x0, b.x0), a.x1 = max(a.x1, b.x1);
        a.y0 = min(a.y0, b.y0), a.y1 = max(a.y1, b.y1);
    }
    void pull(int l, int r) {
        int m = (l + r) / 2;
        t[m].sum = p[m].w + (l < m ? t[(l + m) / 2].sum : 0) + (m + 1 < r ? t[(m + 1 + r) / 2].sum : 0);
    }
    void apply(int l, int r, ll v) {                  // add v to every point of the subtree
        if (l >= r) return;
        int m = (l + r) / 2;
        p[m].w += v;
        t[m].sum += v * (r - l);
        t[m].tag += v;
    }
    void push_down(int l, int r) {
        int m = (l + r) / 2;
        if (t[m].tag == 0) return;
        apply(l, m, t[m].tag);
        apply(m + 1, r, t[m].tag);
        t[m].tag = 0;
    }
    static bool outside(const Node& b, ll X0, ll X1, ll Y0, ll Y1) { return b.x1 < X0 || X1 < b.x0 || b.y1 < Y0 || Y1 < b.y0; }
    static bool inside(const Node& b, ll X0, ll X1, ll Y0, ll Y1) { return X0 <= b.x0 && b.x1 <= X1 && Y0 <= b.y0 && b.y1 <= Y1; }
    bool has(int m, ll X0, ll X1, ll Y0, ll Y1) const { return X0 <= p[m].x && p[m].x <= X1 && Y0 <= p[m].y && p[m].y <= Y1; }

    void add(ll X0, ll X1, ll Y0, ll Y1, ll v) { add(0, p.size(), X0, X1, Y0, Y1, v); }
    void add(int l, int r, ll X0, ll X1, ll Y0, ll Y1, ll v) {
        if (l >= r) return;
        int m = (l + r) / 2;
        if (outside(t[m], X0, X1, Y0, Y1)) return;
        if (inside(t[m], X0, X1, Y0, Y1)) return apply(l, r, v);
        push_down(l, r);
        if (has(m, X0, X1, Y0, Y1)) p[m].w += v;
        add(l, m, X0, X1, Y0, Y1, v);
        add(m + 1, r, X0, X1, Y0, Y1, v);
        pull(l, r);
    }
    ll sum(ll X0, ll X1, ll Y0, ll Y1) { return sum(0, p.size(), X0, X1, Y0, Y1); }
    ll sum(int l, int r, ll X0, ll X1, ll Y0, ll Y1) {
        if (l >= r) return 0;
        int m = (l + r) / 2;
        if (outside(t[m], X0, X1, Y0, Y1)) return 0;
        if (inside(t[m], X0, X1, Y0, Y1)) return t[m].sum;
        push_down(l, r);
        return (has(m, X0, X1, Y0, Y1) ? p[m].w : 0) + sum(l, m, X0, X1, Y0, Y1) + sum(m + 1, r, X0, X1, Y0, Y1);
    }
};

int main() {
    int n, q;
    if (!(cin >> n)) return 0;
    vector<Point> pts(n);
    for (auto& a : pts) cin >> a.x >> a.y >> a.w;
    KDTreeLazy T(pts);
    cin >> q;
    while (q--) {
        int type;
        ll X0, X1, Y0, Y1, v;
        cin >> type >> X0 >> X1 >> Y0 >> Y1;
        if (type == 1) cin >> v, T.add(X0, X1, Y0, Y1, v);
        else cout << T.sum(X0, X1, Y0, Y1) << '\n';
    }
    return 0;
}
