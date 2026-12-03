// Template: offline rectangle sums over weighted points (sweep over x + Fenwick tree over compressed y)
// Signal: static points (no updates), many "sum / count of points in a rectangle" questions, coordinates
//   too large for a grid (up to 1e9), all questions known in advance.
// Assumes: integer coordinates of any size; inclusive rectangles x1 <= x <= x2, y1 <= y <= y2 (x1 <= x2,
//   y1 <= y2; a judge's half-open [l, r) becomes [l, r - 1] once, when reading); y values are compressed
//   to ranks 1..k so the Fenwick tree stays 1-based; query ids 0..q-1, answers returned in input order.
// Exposes: rectangle_sums(points, rects) -> vector<long long>; Point {x, y, w}, Rect {x1, y1, x2, y2}.
// Complexity: O((N + Q) log(N + Q)) time, O(N + Q) memory (the Fenwick tree has one cell per distinct y).
// Main trap: the "- prefix(x1 - 1)" event must see only points with x <= x1 - 1 (sweep with <=, not <);
//   upper_bound for y2 and lower_bound for y1 when turning y values into ranks.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/2d-range-queries/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/2d-range-queries/rectanglesum/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct Point { long long x, y, w; };
struct Rect { long long x1, y1, x2, y2; };

vector<long long> rectangle_sums(vector<Point> pts, const vector<Rect> &rects) {
    vector<long long> ys;  // compressed y: rank of value v is lower_bound(v) + 1, in 1..k
    for (const auto &p : pts) ys.push_back(p.y);
    sort(ys.begin(), ys.end());
    ys.erase(unique(ys.begin(), ys.end()), ys.end());
    int k = ys.size();
    vector<long long> bit(k + 1, 0);  // 1-based Fenwick tree over ranks
    auto add = [&](int i, long long w) { for (; i <= k; i += i & -i) bit[i] += w; };
    auto prefix = [&](int i) { long long s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; };

    struct Event { long long x; int id, sign; };  // answer[id] += sign * (weight of points with x' <= x in [y1, y2])
    vector<Event> ev;
    for (int id = 0; id < (int)rects.size(); ++id) {
        ev.push_back({rects[id].x2, id, +1});
        ev.push_back({rects[id].x1 - 1, id, -1});
    }
    sort(ev.begin(), ev.end(), [](const Event &a, const Event &b) { return a.x < b.x; });
    sort(pts.begin(), pts.end(), [](const Point &a, const Point &b) { return a.x < b.x; });

    vector<long long> ans(rects.size(), 0);
    size_t p = 0;
    for (const auto &e : ev) {
        while (p < pts.size() && pts[p].x <= e.x) {  // every point with x <= e.x is in the tree
            add(lower_bound(ys.begin(), ys.end(), pts[p].y) - ys.begin() + 1, pts[p].w);
            ++p;
        }
        const Rect &r = rects[e.id];
        int lo = lower_bound(ys.begin(), ys.end(), r.y1) - ys.begin();      // ranks lo + 1 .. hi have y in [y1, y2]
        int hi = upper_bound(ys.begin(), ys.end(), r.y2) - ys.begin();
        ans[e.id] += e.sign * (prefix(hi) - prefix(lo));
    }
    return ans;
}

int main() {
    vector<Point> pts = {{1, 1, 5}, {3, 2, 1}, {2, 5, 7}, {5, 3, 2}, {4, 4, 3}};
    vector<Rect> rects = {{2, 2, 4, 5}, {1, 1, 5, 5}, {6, 1, 9, 9}};
    for (long long s : rectangle_sums(pts, rects)) cout << s << '\n';  // 11, 18, 0
    return 0;
}
