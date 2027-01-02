// Problem: ABC244 Ex - Linear Maximization
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc244/tasks/abc244_h
// Topic: geometry, dynamic convex hull (the logarithmic method: several static hulls)
// Idea: a maximum over a union is the maximum of the maxima, so keep blocks of 1, 2, 4, ... points, each with its own
// static upper and lower chain. A new point is a block of size 1; two blocks of the same size are merged into one of
// twice the size (sorted lists are merged in linear time, then one pass builds the chains). A query binary searches
// every block. Insertion O(log Q) amortized, query O(log^2 Q).

#include <algorithm>
#include <cstdio>
#include <iterator>
#include <limits>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y;
    bool operator<(const Point& o) const { return x != o.x ? x < o.x : y < o.y; }
};

ll cross(const Point& a, const Point& b, const Point& c) { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); }

struct Block {
    vector<Point> pts, up, down;  // all points sorted; the strict chains, both from left to right

    void build() {
        up.clear(), down.clear();
        for (const Point& p : pts) {
            if (!up.empty() && up.back().x == p.x) up.pop_back();  // p is higher
            while (up.size() >= 2 && cross(up[up.size() - 2], up.back(), p) >= 0) up.pop_back();
            up.push_back(p);
            if (!down.empty() && down.back().x == p.x) continue;   // p is higher: useless below
            while (down.size() >= 2 && cross(down[down.size() - 2], down.back(), p) <= 0) down.pop_back();
            down.push_back(p);
        }
    }

    ll best(ll A, ll B) const {
        const vector<Point>& h = B >= 0 ? up : down;
        int lo = 0, hi = (int)h.size() - 1;  // the first corner whose right edge does not increase A x + B y
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (A * (h[mid + 1].x - h[mid].x) + B * (h[mid + 1].y - h[mid].y) > 0) lo = mid + 1;
            else hi = mid;
        }
        return A * h[lo].x + B * h[lo].y;
    }
};

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    vector<Block> blocks;  // sizes are distinct powers of two, decreasing
    while (q--) {
        ll x, y, A, B;
        scanf("%lld %lld %lld %lld", &x, &y, &A, &B);
        Block cur;
        cur.pts = {{x, y}};
        while (!blocks.empty() && blocks.back().pts.size() == cur.pts.size()) {
            vector<Point> all;
            all.reserve(2 * cur.pts.size());
            merge(blocks.back().pts.begin(), blocks.back().pts.end(), cur.pts.begin(), cur.pts.end(), back_inserter(all));
            cur.pts = std::move(all);
            blocks.pop_back();
        }
        cur.build();
        blocks.push_back(std::move(cur));
        ll ans = numeric_limits<ll>::min();
        for (const Block& b : blocks) ans = max(ans, b.best(A, B));
        printf("%lld\n", ans);
    }
    return 0;
}
