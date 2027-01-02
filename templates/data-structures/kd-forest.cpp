// Template: k-d forest: online point insertion by the logarithmic method (trees of sizes 2^k in one array)
// Signal: "add a point" mixed with rectangle sums or nearest-point queries, online, coordinates too large for a grid,
//         or a memory limit too small for nested structures.
// Assumes: 0-based point array; a tree is a half-open range [l, r) whose root is the middle index; query rectangles
//          are inclusive; duplicates allowed. Distances are Manhattan: |x|, |y| <= 2 * 10^18; sums fit in long long.
// Exposes: KDForest; insert(x, y, w); sum(X0, X1, Y0, Y1); nearest(x, y) -> distance, or -1 when empty;
//          KDForest(points) builds from n points at once in O(n log n).
// Complexity: insert O(log^2 n) amortized (O(n log n) in the worst single call); sum O(sqrt n) worst case;
//             nearest: no good worst-case bound; O(n) memory (64 bytes per point, no pointers).
// Main trap: rebuilding the trees of the old sizes again and again: the last lowbit(n) points form the new tree, no more.
// Demo input: q, then lines "1 x y w" (insert) or "2 x0 x1 y0 y1" (sum) or "3 x y" (nearest). Demo output: the answers.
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

struct KDForest {
    struct Node {
        ll x0, x1, y0, y1, sum;
    };
    vector<Point> p;
    vector<Node> t;

    KDForest() {}
    explicit KDForest(vector<Point> pts) : p(std::move(pts)), t(p.size()) {
        each_tree([&](int l, int r) { build(l, r, 0); });
    }

    // The trees are the binary digits of n, largest first: n = 13 = 8 + 4 + 1 gives [0, 8), [8, 12), [12, 13).
    template <class F>
    void each_tree(F f) const {
        int n = p.size(), l = 0;
        for (int k = 30; k >= 0; --k)
            if (n >> k & 1) f(l, l + (1 << k)), l += 1 << k;
    }

    void insert(ll x, ll y, ll w) {
        p.push_back({x, y, w});
        t.push_back({});
        int n = p.size();
        build(n - (n & -n), n, 0);                    // the new point and every tree smaller than 2^k, k = ctz(n)
    }

    void build(int l, int r, int axis) {
        if (l >= r) return;
        int m = (l + r) / 2;
        nth_element(p.begin() + l, p.begin() + m, p.begin() + r,
                    [&](const Point& a, const Point& b) { return axis ? a.y < b.y : a.x < b.x; });
        build(l, m, !axis);
        build(m + 1, r, !axis);
        t[m] = {p[m].x, p[m].x, p[m].y, p[m].y, p[m].w};
        if (l < m) absorb(t[m], t[(l + m) / 2]);
        if (m + 1 < r) absorb(t[m], t[(m + 1 + r) / 2]);
    }
    static void absorb(Node& a, const Node& b) {
        a.x0 = min(a.x0, b.x0), a.x1 = max(a.x1, b.x1);
        a.y0 = min(a.y0, b.y0), a.y1 = max(a.y1, b.y1);
        a.sum += b.sum;
    }

    ll sum(ll X0, ll X1, ll Y0, ll Y1) const {
        ll s = 0;
        each_tree([&](int l, int r) { s += sum(l, r, X0, X1, Y0, Y1); });
        return s;
    }
    ll sum(int l, int r, ll X0, ll X1, ll Y0, ll Y1) const {
        if (l >= r) return 0;
        int m = (l + r) / 2;
        const Node& b = t[m];
        if (b.x1 < X0 || X1 < b.x0 || b.y1 < Y0 || Y1 < b.y0) return 0;
        if (X0 <= b.x0 && b.x1 <= X1 && Y0 <= b.y0 && b.y1 <= Y1) return b.sum;
        bool in = X0 <= p[m].x && p[m].x <= X1 && Y0 <= p[m].y && p[m].y <= Y1;
        return (in ? p[m].w : 0) + sum(l, m, X0, X1, Y0, Y1) + sum(m + 1, r, X0, X1, Y0, Y1);
    }

    static ll box_near(const Node& b, ll x, ll y) { return max({b.x0 - x, x - b.x1, 0LL}) + max({b.y0 - y, y - b.y1, 0LL}); }
    ll nearest(ll x, ll y) const {
        ll best = -1;                                 // shared by all trees: a good early answer prunes the rest
        each_tree([&](int l, int r) { nearest(l, r, x, y, best); });
        return best;
    }
    void nearest(int l, int r, ll x, ll y, ll& best) const {
        if (l >= r) return;
        int m = (l + r) / 2;
        if (best >= 0 && box_near(t[m], x, y) >= best) return;
        ll d = (p[m].x < x ? x - p[m].x : p[m].x - x) + (p[m].y < y ? y - p[m].y : p[m].y - y);
        if (best < 0 || d < best) best = d;
        bool right = m + 1 < r && (l == m || box_near(t[(m + 1 + r) / 2], x, y) < box_near(t[(l + m) / 2], x, y));
        if (right) nearest(m + 1, r, x, y, best), nearest(l, m, x, y, best);
        else nearest(l, m, x, y, best), nearest(m + 1, r, x, y, best);
    }
};

int main() {
    int q;
    if (!(cin >> q)) return 0;
    KDForest F;
    while (q--) {
        int type;
        ll a, b, c, d;
        cin >> type >> a >> b;
        if (type == 1) cin >> c, F.insert(a, b, c);
        else if (type == 2) cin >> c >> d, cout << F.sum(a, b, c, d) << '\n';
        else cout << F.nearest(a, b) << '\n';
    }
    return 0;
}
